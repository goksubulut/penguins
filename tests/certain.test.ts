// The two items left open in docs/DEBUG_RAPORU.md: when is an expectiminimax result
// "certain", and what happens when the AI worker fails.
import { describe, expect, it, vi } from 'vitest';
import { emptyStats, evaluate, expectiDeepening, expectiminimax, fallbackMove } from '../src/ai';
import {
  actions,
  applyMelt,
  initialMeltState,
  isTerminal,
  meltOutcomes,
  mulberry32,
  randomMelt,
  result,
  utility,
  WIN,
  type GameState,
} from '../src/engine';

vi.mock('../src/state/aiClient', () => {
  class SearchCancelled extends Error {}
  class SearchFailed extends Error {}
  return {
    SearchCancelled,
    SearchFailed,
    requestSearch: () => Promise.reject(new SearchFailed('boom')),
    cancelSearch: () => {},
    resetAI: () => {},
    requestCompare: () => new Promise(() => {}),
  };
});

const { current, useGame } = await import('../src/state/gameStore');

const E1 = evaluate('E1');
const sameMove = (a: unknown, b: unknown) => JSON.stringify(a) === JSON.stringify(b);
type Chance = 'average' | 'min' | 'max';

/** Plain expectiminimax without pruning; chance nodes average, or take the min / max. */
function brute(s: GameState, plies: number, depth: number, chance: Chance): number {
  if (isTerminal(s)) return utility(s, 'red');
  if (s.meltPending) {
    const vs = meltOutcomes(s).map((o) => ({
      p: o.p,
      v: brute(applyMelt(s, o.tile), plies, depth, chance),
    }));
    if (chance === 'average') return vs.reduce((a, x) => a + x.p * x.v, 0);
    return chance === 'min' ? Math.min(...vs.map((x) => x.v)) : Math.max(...vs.map((x) => x.v));
  }
  if (plies >= depth) return E1(s);
  const vs = actions(s).map((m) => brute(result(s, m), plies + 1, depth, chance));
  return s.toMove === 'red' ? Math.max(...vs) : Math.min(...vs);
}

/** Melt-mode positions, red to move, from the opening to the late game. */
function positions(count: number, seed: number, late: boolean): GameState[] {
  const rnd = mulberry32(seed);
  const out: GameState[] = [];
  for (let k = 0; out.length < count && k < count * 20; k++) {
    let s = initialMeltState(late ? 8 + (k % 2) : 6 + (k % 3), 'blue', seed * 1000 + k);
    const plies = late ? 24 + (rnd() % 30) : rnd() % 16;
    for (let i = 0; i < plies && !isTerminal(s); i++) {
      if (s.meltPending) {
        s = applyMelt(
          s,
          randomMelt(s, () => rnd() / 2 ** 32),
        );
        continue;
      }
      const ms = actions(s);
      s = result(s, ms[rnd() % ms.length]);
    }
    if (!isTerminal(s) && !s.meltPending && s.toMove === 'red') out.push(s);
  }
  return out;
}

describe('expectiminimax: a certain result is proven, not guessed from a threshold', () => {
  it('chance = min / max equals the plain worst / best-melt definition', () => {
    for (const [k, s] of positions(20, 21, false).entries()) {
      const depth = 1 + (k % 3);
      for (const chance of ['min', 'max'] as const)
        expect(expectiminimax(s, { depth, evaluator: E1, chance }).value).toBe(
          brute(s, 0, depth, chance),
        );
    }
  });

  it('certain ⇔ the side that seems to win also wins when every melt goes against it', () => {
    let decisive = 0;
    for (const s of positions(60, 7, true)) {
      const stats = emptyStats();
      const r = expectiDeepening(s, {
        timeMs: 60_000,
        maxDepth: 4,
        evaluator: E1,
        ordering: true,
        stats,
        traceMode: 'off',
      });
      const d = stats.depth;
      expect(r.value).toBeCloseTo(brute(s, 0, d, 'average'));
      const worst = r.value > 0 ? brute(s, 0, d, 'min') : brute(s, 0, d, 'max');
      const expected = Math.abs(r.value) > WIN / 2 && Math.abs(worst) > WIN / 2;
      expect(r.certain).toBe(expected);
      if (r.certain) decisive++;
      // Iterative deepening stops early only on a certain result.
      if (d < 4 && d < s.broken.filter((b) => !b).length - 1) expect(r.certain).toBe(true);
    }
    expect(decisive).toBeGreaterThan(0);
  }, 60_000);
});

describe('AI worker failure', () => {
  it('fallbackMove always returns a legal move when there is one', () => {
    for (const s of positions(30, 3, false))
      expect(actions(s).some((m) => sameMove(m, fallbackMove(s)!))).toBe(true);
  });

  it('a failed search plays a fallback move instead of staying on "thinking"', async () => {
    const err = vi.spyOn(console, 'error').mockImplementation(() => {});
    const g = useGame.getState();
    g.setFirst('red');
    g.startGame('ai');
    const before = current(useGame.getState());
    expect(before.toMove).toBe('red');
    await useGame.getState().runAI();
    const after = useGame.getState();
    expect(after.thinking).toBe(false);
    expect(after.history.length).toBe(2);
    expect(actions(before).some((m) => sameMove(m, after.moves[0]))).toBe(true);
    expect(err).toHaveBeenCalled();
    err.mockRestore();
  });
});
