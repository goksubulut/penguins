import { describe, expect, it } from 'vitest';
import { buildTree, countSkipped, LEVELS, sameMove, search } from '../src/ai';
import { TEST_POSITIONS } from '../src/ai/testPositions';

describe('tree from summary trace', () => {
  for (const level of [LEVELS.penguen, LEVELS.imparator]) {
    it(`best path = played move (${level.id})`, () => {
      for (const { state } of TEST_POSITIONS.slice(0, 6)) {
        const r = search({ state, level: { ...level, timeMs: 200 }, traceMode: 'summary' });
        const { root } = buildTree(r.trace);
        expect(root).not.toBeNull();
        expect(sameMove(root!.bestMove, r.move)).toBe(true);
        expect(root!.value).toBe(r.value);
        // the chosen child exists at level 1 and carries the root value
        const chosen = root!.children.find((c) => sameMove(c.move, r.move))!;
        expect(chosen.value).toBe(r.value);
        // every node in a summary trace is at most 2 deep
        for (const c of root!.children)
          for (const g of c.children) expect(g.children).toHaveLength(0);
        expect(countSkipped(root, 1)).toBeLessThanOrEqual(r.stats.prunedChildren);
      }
    });
  }
});
