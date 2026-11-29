import { describe, expect, it } from 'vitest';
import {
  alphaBeta,
  emptyStats,
  evaluate,
  iterativeDeepening,
  LEVELS,
  minimax,
  search,
  territory,
  Trace,
  TranspositionTable,
} from '../src/ai';
import { TEST_POSITIONS } from '../src/ai/testPositions';
import {
  actions,
  initialState,
  isTerminal,
  makeState,
  result,
  WIN,
  type GameState,
} from '../src/engine';

const E1 = evaluate('E1');
const DEPTH = 3;

describe('ai: correctness on 20 positions', () => {
  it('has 20 positions, red to move', () => {
    expect(TEST_POSITIONS).toHaveLength(20);
    for (const p of TEST_POSITIONS) expect(p.state.toMove).toBe('red');
  });

  for (const { name, state } of TEST_POSITIONS) {
    it(`all variants agree: ${name}`, () => {
      const sm = emptyStats();
      const mm = minimax(state, { depth: DEPTH, evaluator: E1, stats: sm });
      const variants = [
        { ordering: false, tt: null },
        { ordering: true, tt: null },
        { ordering: true, tt: new TranspositionTable() },
      ];
      for (const v of variants) {
        const st = emptyStats();
        const ab = alphaBeta(state, { depth: DEPTH, evaluator: E1, stats: st, ...v });
        expect(ab.value).toBe(mm.value);
        expect(st.nodes).toBeLessThanOrEqual(sm.nodes);
      }
      // plain alpha-beta (same order as minimax) picks the same move
      const ab = alphaBeta(state, { depth: DEPTH, evaluator: E1 });
      expect(ab.move).toEqual(mm.move);
    });
  }
});

describe('ai: obvious moves', () => {
  it('takes a win in one', () => {
    // Blue at A1 with A2 and B2 broken can only escape via B1/C1.
    // Red at D1 slides to B1 and blue is trapped.
    const s = makeState(4, { r: 0, c: 0 }, { r: 0, c: 3 }, 'red', [
      { r: 1, c: 0 },
      { r: 1, c: 1 },
    ]);
    const r = search({ state: s, level: LEVELS.penguen, traceMode: 'off' });
    expect(r.move!.to).toEqual({ r: 0, c: 1 });
    expect(r.value).toBeGreaterThan(WIN / 2);
  });

  it('avoids a loss in one when it can', () => {
    const blueWinsNow = (t: GameState) => actions(t).some((b) => isTerminal(result(t, b)));
    for (const { state } of TEST_POSITIONS) {
      const r = search({ state, level: LEVELS.penguen, traceMode: 'off' });
      const someSafe = actions(state).some((m) => !blueWinsNow(result(state, m)));
      if (someSafe) expect(blueWinsNow(result(state, r.move!))).toBe(false);
    }
  });
});

describe('ai: trace consistency (full mode)', () => {
  it('enter count = nodes, every enter has exit, skipped = prunedChildren', () => {
    const s = initialState(4, 'red');
    const trace = new Trace('full');
    const st = emptyStats();
    alphaBeta(s, { depth: 3, evaluator: E1, stats: st, trace });
    expect(trace.overflow).toBe(false);
    const enters = trace.events.filter((e) => e.type === 'enter');
    const exits = trace.events.filter((e) => e.type === 'exit');
    expect(enters.length).toBe(st.nodes);
    expect(exits.length).toBe(st.nodes);
    const skipped = trace.events.reduce(
      (n, e) => n + (e.type === 'prune' ? e.skippedMoves.length : 0),
      0,
    );
    expect(skipped).toBe(st.prunedChildren);
    expect(st.prunedChildren).toBeGreaterThan(0);
  });

  it('is deterministic', () => {
    const s = TEST_POSITIONS[8].state;
    const a = search({ state: s, level: LEVELS.penguen, traceMode: 'summary' });
    const b = search({ state: s, level: LEVELS.penguen, traceMode: 'summary' });
    expect(a.move).toEqual(b.move);
    expect(a.trace).toEqual(b.trace);
  });
});

describe('ai: iterative deepening', () => {
  it('respects the time limit (+100 ms)', () => {
    for (const { state } of TEST_POSITIONS.slice(0, 4)) {
      const t0 = performance.now();
      const r = iterativeDeepening(state, {
        timeMs: 300,
        evaluator: evaluate('E4'),
        ordering: true,
        tt: new TranspositionTable(),
        stats: emptyStats(),
        traceMode: 'summary',
      });
      expect(performance.now() - t0).toBeLessThan(400);
      expect(r.move).not.toBeNull();
    }
  });
});

describe('ai: territory BFS', () => {
  it('splits the empty 4x4 symmetrically', () => {
    const t = territory(initialState(4, 'blue'));
    expect(t.red).toBe(t.blue);
  });
});

describe('ai: Mind Panel numbers = benchmark numbers', () => {
  it('Penguen level reports the same node / prune counts as plain alpha-beta depth 4', () => {
    for (const { state } of TEST_POSITIONS.slice(0, 10)) {
      const panel = search({ state, level: LEVELS.penguen, traceMode: 'summary' }).stats;
      const st = emptyStats();
      alphaBeta(state, { depth: 4, evaluator: E1, stats: st });
      expect(panel.nodes).toBe(st.nodes);
      expect(panel.prunedChildren).toBe(st.prunedChildren);
    }
  });
});
