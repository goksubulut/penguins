// Regression tests for the bugs in docs/DEBUG_RAPORU.md.
import { fmtScore } from '../src/ui/strings';
import { renderToStaticMarkup } from 'react-dom/server';
import { createElement } from 'react';
import { describe, expect, it, vi } from 'vitest';
import { evaluate, expectiminimax, LEVELS, search } from '../src/ai';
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
  type GameState,
} from '../src/engine';

vi.mock('../src/state/aiClient', () => ({
  requestSearch: () => new Promise(() => {}),
  cancelSearch: () => {},
  resetAI: () => {},
  requestCompare: () => new Promise(() => {}),
  SearchCancelled: class extends Error {},
}));

const { current, sanitizePrefs, undoTarget, useGame } = await import('../src/state/gameStore');
const { GhostReplay } = await import('../src/ui/components/GhostReplay');
const { controlOwnsKey } = await import('../src/ui/keys');

const E1 = evaluate('E1');

/** Plain expectiminimax without pruning (the definition on slide 32). */
function brute(s: GameState, plies: number, depth: number): number {
  if (isTerminal(s)) return utility(s, 'red');
  if (s.meltPending)
    return meltOutcomes(s).reduce((a, o) => a + o.p * brute(applyMelt(s, o.tile), plies, depth), 0);
  if (plies >= depth) return E1(s);
  const vs = actions(s).map((m) => brute(result(s, m), plies + 1, depth));
  return s.toMove === 'red' ? Math.max(...vs) : Math.min(...vs);
}

/** Random melt-mode positions with red to move and no pending melt. */
function meltPositions(count: number, seed: number): GameState[] {
  const rnd = mulberry32(seed);
  const out: GameState[] = [];
  for (let k = 0; out.length < count && k < count * 10; k++) {
    let s = initialMeltState(6 + (k % 3), 'blue', k);
    const plies = rnd() % 16;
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

describe('bug 1: Yavru in melt mode picks among exact values', () => {
  it('exactRoot gives every root move its exact expectiminimax value', () => {
    for (const s of meltPositions(25, 3)) {
      const r = expectiminimax(s, { depth: 2, evaluator: E1, exactRoot: true });
      for (const c of r.rootChildren) expect(c.value).toBeCloseTo(brute(result(s, c.move), 1, 2));
    }
  });

  it('the move Yavru plays is always one of the best (positions where it used to fail)', () => {
    const ps = meltPositions(100, 7);
    for (const [k, s] of ps.entries()) {
      const r = search({ state: s, level: LEVELS.yavru, traceMode: 'off', seed: k });
      expect(brute(result(s, r.move!), 1, 2)).toBeCloseTo(brute(s, 0, 2));
    }
  });
});

describe('bug 2: ghost replay draws a Fok side as a seal', () => {
  it('passes the species down to the ghosts', () => {
    const s = initialMeltState(6, 'blue', 1);
    const m = actions(s)[0];
    const timeline = {
      sequences: [{ moves: [m], pruned: false }],
      frames: [{ seq: 0, shown: 1, at: 0 }],
      pv: [m],
      arrowsAt: 0,
      total: 0,
    };
    const html = renderToStaticMarkup(
      createElement(
        'svg',
        null,
        createElement(GhostReplay, { root: s, timeline, frame: 0, species: { blue: 'seal' } }),
      ),
    );
    expect(html).toContain('seal_ghost_blue');
  });
});

describe('store bugs', () => {
  it('bug 3: a new arena from the menu starts at 0:0, "next game" keeps the score', () => {
    const g = useGame.getState();
    g.startGame('arena');
    useGame.getState().recordArenaResult('red', useGame.getState().gameId);
    useGame.getState().startGame(); // "Sonraki oyun" in the end modal
    expect(useGame.getState().arenaScore.red).toBe(1);
    useGame.getState().toMenu();
    useGame.getState().setPref('blueLevel', 'yavru');
    useGame.getState().startGame('arena');
    expect(useGame.getState().arenaScore).toEqual({ blue: 0, red: 0 });
  });

  it('bug 5: undo keeps the melt that is still on the board and drops the old search', () => {
    useGame.getState().setPref('mode', 'melt');
    useGame.getState().setPref('size', 6);
    useGame.getState().setLevel('yavru');
    useGame.getState().setFirst('blue');
    useGame.getState().startGame('ai');
    const play = () => {
      const st = useGame.getState();
      useGame.getState().playMove(actions(current(st))[0]);
      if (current(useGame.getState()).meltPending) useGame.getState().resolveMelt();
    };
    for (let i = 0; i < 4; i++) play(); // melts after move 2 and move 4
    const fake = { move: null } as never;
    useGame.setState({ lastSearch: fake, lastSearchState: current(useGame.getState()) });
    expect(useGame.getState().melts.map((x) => x.ply)).toEqual([2, 4]);
    useGame.getState().undo();
    const st = useGame.getState();
    const s = current(st);
    expect(s.ply).toBe(2);
    expect(st.melts.map((x) => x.ply)).toEqual([2]);
    for (const x of st.melts) expect(s.broken[x.tile]).toBe(1);
    expect(st.lastSearch).toBeNull();
    expect(st.lastSearchState).toBeNull();
  });

  it('bug 6: nothing to undo when only the AI has moved', () => {
    useGame.getState().setPref('mode', 'classic');
    useGame.getState().setFirst('red');
    useGame.getState().startGame('ai');
    const s0 = current(useGame.getState());
    useGame.getState().playMove(actions(s0)[0]);
    expect(undoTarget(useGame.getState().history)).toBe(0);
    // the player moved: undo takes that move back (AI to move → player to move)
    useGame.getState().playMove(actions(current(useGame.getState()))[0]);
    expect(undoTarget(useGame.getState().history)).toBe(2);
    useGame.getState().playMove(actions(current(useGame.getState()))[0]);
    expect(undoTarget(useGame.getState().history)).toBe(2);
    useGame.getState().setFirst('blue');
  });

  it('bug 8: stored prefs are validated', () => {
    const def = sanitizePrefs(
      {
        mode: 'classic',
        size: 7,
        blueLevel: 'imparator',
        mindPanel: true,
        ghosts: true,
        ghostSpeed: 'normal',
        territory: false,
      },
      {},
    );
    expect(sanitizePrefs(def, { blueLevel: 'kral', size: 12, mode: 'x', ghosts: 'yes' })).toEqual(
      def,
    );
    expect(sanitizePrefs(def, null)).toEqual(def);
    expect(sanitizePrefs(def, { blueLevel: 'constructor' }).blueLevel).toBe('imparator');
    expect(sanitizePrefs(def, { blueLevel: 'fok', size: 9, mode: 'melt' })).toMatchObject({
      blueLevel: 'fok',
      size: 9,
      mode: 'melt',
    });
  });
});

describe('bug 4: training shortcuts leave focused controls alone', () => {
  const el = (tag: string) => ({
    closest: (sel: string) => (sel.split(', ').includes(tag) ? {} : null),
  });
  it('ignores keys on inputs and Space on buttons', () => {
    expect(controlOwnsKey(el('input'), 'ArrowRight')).toBe(true);
    expect(controlOwnsKey(el('button'), ' ')).toBe(true);
    expect(controlOwnsKey(el('button'), 'ArrowRight')).toBe(false);
    expect(controlOwnsKey(el('div'), ' ')).toBe(false);
    expect(controlOwnsKey(null, ' ')).toBe(false);
  });
  it('a focused checkbox keeps only Space, a range input everything but Space', () => {
    const box = el('input[type="checkbox"]');
    expect(controlOwnsKey(box, ' ')).toBe(true);
    for (const k of ['ArrowRight', 'ArrowLeft', 'Home', 'End'])
      expect(controlOwnsKey(box, k)).toBe(false);
    const range = el('input[type="range"]');
    expect(controlOwnsKey(range, 'ArrowRight')).toBe(true);
    expect(controlOwnsKey(range, ' ')).toBe(false);
  });
});

describe('score format', () => {
  it('uses the decimal comma and a real minus sign', () => {
    expect([1.5, -0.5, 0, -0.04, 4].map(fmtScore)).toEqual(['+1,5', '−0,5', '0', '0', '+4']);
  });
});

// Heavy loops: allow well past the 5 s default so slower CI machines do not time out.
describe('fuzz: engine invariants and search agreement', { timeout: 60_000 }, () => {
  it('random games on every size and mode keep hash, swap and termination invariants', async () => {
    const { computeHash, combine } = await import('../src/engine/hash');
    const { idx, initialState, swapColors, movesFor } = await import('../src/engine');
    const rnd = mulberry32(42);
    const hashOk = (s: GameState) => {
      const n = s.size;
      const [a, b] = computeHash(
        n,
        s.broken,
        idx(s.pos.blue.r, s.pos.blue.c, n),
        idx(s.pos.red.r, s.pos.red.c, n),
        s.toMove,
      );
      return a === s.h1 && b === s.h2 && combine(a, b) === s.hash;
    };
    for (const size of [4, 6, 7, 8, 9])
      for (const melt of [false, true])
        for (let g = 0; g < 20; g++) {
          const first = g % 2 ? 'red' : 'blue';
          let s = melt ? initialMeltState(size, first, g) : initialState(size, first);
          let steps = 0;
          while (!isTerminal(s)) {
            expect(hashOk(s)).toBe(true);
            const sw = swapColors(s);
            expect(hashOk(sw)).toBe(true);
            expect(swapColors(sw).hash).toBe(s.hash);
            expect(actions(sw)).toHaveLength(movesFor(s, s.toMove).length);
            if (s.meltPending) {
              s = applyMelt(
                s,
                randomMelt(s, () => rnd() / 2 ** 32),
              );
              continue;
            }
            const ms = actions(s);
            s = result(s, ms[rnd() % ms.length]);
            steps++;
            expect(steps).toBeLessThanOrEqual(size * size);
          }
          expect(hashOk(s)).toBe(true);
        }
  });

  it('alpha-beta (any options) and iterative deepening equal minimax on random positions', async () => {
    const { alphaBeta, emptyStats, iterativeDeepening, minimax, TranspositionTable } =
      await import('../src/ai');
    const { initialState } = await import('../src/engine');
    const E4 = evaluate('E4');
    const rnd = mulberry32(5);
    for (let k = 0; k < 60; k++) {
      const size = 4 + (k % 4);
      let s = initialState(size, k % 2 ? 'red' : 'blue');
      const plies = rnd() % (size * 2);
      for (let i = 0; i < plies && !isTerminal(s); i++) {
        const ms = actions(s);
        s = result(s, ms[rnd() % ms.length]);
      }
      if (isTerminal(s)) continue;
      const depth = 1 + (k % 3);
      for (const ev of [E1, E4]) {
        const mm = minimax(s, { depth, evaluator: ev }).value;
        for (const o of [{}, { ordering: true }, { ordering: true, tt: new TranspositionTable() }])
          expect(alphaBeta(s, { depth, evaluator: ev, ...o }).value).toBeCloseTo(mm);
        const it = iterativeDeepening(s, {
          timeMs: 60_000,
          maxDepth: depth,
          evaluator: ev,
          ordering: true,
          tt: new TranspositionTable(),
          stats: emptyStats(),
          traceMode: 'off',
        });
        expect(it.value).toBeCloseTo(mm);
      }
    }
  });

  it('expectiminimax with pruning equals the plain definition', () => {
    for (const [k, s] of meltPositions(30, 11).entries()) {
      const depth = 1 + (k % 3);
      for (const ordering of [false, true])
        expect(expectiminimax(s, { depth, evaluator: E1, ordering }).value).toBeCloseTo(
          brute(s, 0, depth),
        );
    }
  });
});
