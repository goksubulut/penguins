import { describe, expect, it } from 'vitest';
import {
  actions,
  applyMelt,
  crackCount,
  idx,
  initialMeltState,
  isTerminal,
  loserOf,
  makeState,
  meltOutcomes,
  mulberry32,
  randomMelt,
  result,
  swapColors,
  utility,
  withCracks,
  WIN,
  type GameState,
} from '../src/engine';
import { evaluate, expectiDeepening, expectiminimax, mcts, alphaBeta } from '../src/ai';
import { emptyStats } from '../src/ai/stats';

describe('melt mode: rules', () => {
  it('places point-symmetric cracks away from the start corners', () => {
    for (const size of [6, 7, 8, 9]) {
      const s = initialMeltState(size, 'blue', 42);
      const n = size * size;
      const cracked = [...s.cracked!.keys()].filter((i) => s.cracked![i]);
      expect(cracked).toHaveLength(crackCount(size));
      for (const i of cracked) expect(s.cracked![n - 1 - i]).toBe(1);
      expect(s.cracked![0]).toBe(0);
      expect(s.cracked![1]).toBe(0);
      expect(s.cracked![size]).toBe(0);
      expect(s.cracked![n - 1]).toBe(0);
    }
  });

  it('a melt is due after every full round', () => {
    let s = initialMeltState(7, 'blue', 1);
    s = result(s, actions(s)[0]);
    expect(s.meltPending).toBe(false);
    s = result(s, actions(s)[0]);
    expect(s.meltPending).toBe(true);
    expect(isTerminal(s)).toBe(false);
    const o = meltOutcomes(s);
    expect(o.length).toBe(8);
    expect(o.reduce((a, b) => a + b.p, 0)).toBeCloseTo(1);
    const after = applyMelt(s, o[0].tile);
    expect(after.meltPending).toBe(false);
    expect(after.broken[o[0].tile]).toBe(1);
    expect(meltOutcomes({ ...after, meltPending: true })).toHaveLength(7);
  });

  it('a penguin on the melting tile sinks and loses', () => {
    const s = withCracks(
      makeState(5, { r: 2, c: 2 }, { r: 4, c: 4 }, 'blue', [], 2),
      [{ r: 2, c: 2 }],
      true,
    );
    const after = applyMelt(s, idx(2, 2, 5));
    expect(after.sunk).toBe('blue');
    expect(isTerminal(after)).toBe(true);
    expect(loserOf(after)).toBe('blue');
    expect(utility(after, 'red')).toBeGreaterThan(WIN / 2);
  });

  it('a tile the penguin leaves is no longer cracked', () => {
    const s0 = withCracks(makeState(5, { r: 0, c: 0 }, { r: 4, c: 4 }, 'blue'), [
      { r: 0, c: 0 },
      { r: 3, c: 3 },
    ]);
    const s1 = result(s0, actions(s0)[0]);
    expect(s1.cracked![0]).toBe(0);
  });

  it('swapColors keeps the cracks and mirrors the sunk penguin', () => {
    const s = initialMeltState(7, 'blue', 3);
    const w = swapColors(s);
    expect(w.pos.red).toEqual(s.pos.blue);
    expect(w.toMove).toBe('red');
    expect(w.cracked).toBe(s.cracked);
    expect(swapColors({ ...s, sunk: 'blue' }).sunk).toBe('red');
  });
});

/** Reference EXPECTIMINIMAX without any pruning (slide 32, literally). */
function reference(s: GameState, plies: number, ev: (s: GameState) => number): number {
  if (isTerminal(s)) return utility(s, 'red');
  if (s.meltPending) {
    return meltOutcomes(s).reduce(
      (a, o) => a + o.p * reference(applyMelt(s, o.tile), plies, ev),
      0,
    );
  }
  if (plies === 0) return ev(s);
  const vals = actions(s).map((m) => reference(result(s, m), plies - 1, ev));
  return s.toMove === 'red' ? Math.max(...vals) : Math.min(...vals);
}

function randomMeltPosition(seed: number): GameState {
  const rnd = mulberry32(seed);
  let s = initialMeltState(5, 'red', seed);
  const k = 2 + (rnd() % 5);
  for (let i = 0; i < k && !isTerminal(s); i++) {
    if (s.meltPending)
      s = applyMelt(
        s,
        randomMelt(s, () => rnd() / 2 ** 32),
      );
    if (isTerminal(s)) break;
    const ms = actions(s);
    s = result(s, ms[rnd() % ms.length]);
  }
  if (s.meltPending && !isTerminal(s))
    s = applyMelt(
      s,
      randomMelt(s, () => rnd() / 2 ** 32),
    );
  return s;
}

describe('expectiminimax', () => {
  const ev = evaluate('E1');

  it('alpha-beta inside expectiminimax gives the exact expectiminimax value', () => {
    let checked = 0;
    for (let seed = 1; checked < 15 && seed < 200; seed++) {
      const s = randomMeltPosition(seed);
      if (isTerminal(s) || s.toMove !== 'red') continue;
      for (const d of [1, 2, 3]) {
        const r = expectiminimax(s, { depth: d, evaluator: ev, ordering: d === 3 });
        expect(r.value).toBeCloseTo(reference(s, d, ev), 6);
      }
      checked++;
    }
    expect(checked).toBe(15);
  });

  it('without cracks it is the same as alpha-beta', () => {
    const s = makeState(6, { r: 1, c: 1 }, { r: 4, c: 4 }, 'red', [{ r: 2, c: 2 }]);
    const a = alphaBeta(s, { depth: 4, evaluator: ev });
    const e = expectiminimax(s, { depth: 4, evaluator: ev });
    expect(e.value).toBe(a.value);
  });

  it('avoids standing on the last cracked tile when the melt is certain', () => {
    // Red can step onto C3 (the only cracked tile) — the round then ends and it melts.
    const s0 = makeState(5, { r: 0, c: 0 }, { r: 2, c: 3 }, 'red', [], 1);
    const s = withCracks(s0, [{ r: 2, c: 2 }]);
    const r = expectiminimax(s, { depth: 2, evaluator: ev });
    expect(r.move).not.toBeNull();
    expect(idx(r.move!.to.r, r.move!.to.c, 5)).not.toBe(idx(2, 2, 5));
  });

  it('iterative deepening records chance nodes and a CHANCE trace', () => {
    const s = initialMeltState(7, 'red', 5);
    const stats = emptyStats();
    const r = expectiDeepening(s, {
      timeMs: 300,
      maxDepth: 3,
      evaluator: ev,
      ordering: true,
      stats,
      traceMode: 'summary',
    });
    expect(r.move).not.toBeNull();
    expect(stats.chanceNodes).toBeGreaterThan(0);
    expect(r.trace.events.some((e) => e.type === 'enter' && e.kind === 'CHANCE')).toBe(true);
  });
});

describe('MCTS', () => {
  it('finds a one-move win', () => {
    // Blue at A1 is boxed in except for B1; red can take B1 → blue has no move.
    const s = makeState(4, { r: 0, c: 0 }, { r: 0, c: 3 }, 'red', [
      { r: 1, c: 0 },
      { r: 1, c: 1 },
    ]);
    const r = mcts(s, { timeMs: 0, maxIterations: 3000, seed: 7 });
    expect(r.move?.to).toEqual({ r: 0, c: 1 });
    expect(r.winRate).toBeGreaterThan(0.9);
  });

  it('returns a legal move and counts playouts, also in melt mode', () => {
    for (const s of [
      initialMeltState(7, 'red', 9),
      makeState(7, { r: 0, c: 0 }, { r: 6, c: 6 }, 'red'),
    ]) {
      const stats = emptyStats();
      const r = mcts(s, { timeMs: 0, maxIterations: 500, stats, seed: 3 });
      expect(actions(s).some((m) => m.to.r === r.move!.to.r && m.to.c === r.move!.to.c)).toBe(true);
      expect(stats.playouts).toBe(500);
      expect(r.children.reduce((a, c) => a + c.visits, 0)).toBe(500);
    }
  });
});
