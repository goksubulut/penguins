import { describe, expect, it } from 'vitest';
import { buildTree, ghostSequences, LEVELS, sameMove, search } from '../src/ai';
import { TEST_POSITIONS } from '../src/ai/testPositions';
import { actions, result } from '../src/engine';

describe('ghost sequences', () => {
  it('every sequence really exists in the trace and is legal', () => {
    for (const level of [LEVELS.penguen, { ...LEVELS.imparator, timeMs: 200 }]) {
      for (const { state } of TEST_POSITIONS.slice(0, 8)) {
        const r = search({ state, level, traceMode: 'summary' });
        const seqs = ghostSequences(r.trace);
        const { root } = buildTree(r.trace);
        expect(seqs.length).toBeGreaterThan(0);
        expect(seqs.length).toBeLessThanOrEqual(40);
        for (const seq of seqs) {
          expect(seq.moves.length).toBeLessThanOrEqual(3);
          // path in the tree
          const c = root!.children.find((n) => sameMove(n.move, seq.moves[0]))!;
          expect(c).toBeDefined();
          if (seq.moves.length > 1) {
            if (seq.pruned) {
              expect(c.skipped.some((m) => sameMove(m, seq.moves[1]))).toBe(true);
            } else {
              const g = c.children.find((n) => sameMove(n.move, seq.moves[1]))!;
              expect(g).toBeDefined();
              if (seq.moves[2]) expect(sameMove(g.bestMove, seq.moves[2])).toBe(true);
            }
          }
          // legal from the root
          let s = state;
          for (const m of seq.moves) {
            expect(actions(s).some((a) => sameMove(a, m))).toBe(true);
            s = result(s, m);
          }
        }
      }
    }
  });
});
