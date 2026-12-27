import { describe, expect, it } from 'vitest';
import { buildTree, evaluate, minimax } from '../src/ai';
import { boundsOf, explain } from '../src/training/explain';
import { TRAINING_POSITIONS } from '../src/training/positions';
import { pathsFromRoot, snapshotAt, stateAt } from '../src/training/replay';
import { runTraining } from '../src/training/run';
import { layoutTree } from '../src/training/treeLayout';
import { isTerminal } from '../src/engine';

const pos = (id: string) => TRAINING_POSITIONS.find((p) => p.id === id)!;

describe('training presets', () => {
  it('has at least 4 presets, red to move, not terminal', () => {
    expect(TRAINING_POSITIONS.length).toBeGreaterThanOrEqual(4);
    for (const p of TRAINING_POSITIONS) {
      expect(p.state.size).toBe(4);
      expect(p.state.toMove).toBe('red');
      expect(isTerminal(p.state)).toBe(false);
    }
  });

  it('"Slayt 11": second option (C) is cut off after its first reply', () => {
    const run = runTraining(pos('slide11').state, 'alphabeta', 2, false);
    const root = buildTree(run.events).root!;
    expect(root.children).toHaveLength(3);
    const [b, c, d] = root.children;
    expect(b.skipped).toHaveLength(0);
    expect(b.children).toHaveLength(3);
    expect(c.children).toHaveLength(1);
    expect(c.skipped.length).toBeGreaterThan(0);
    expect(c.children[0].value!).toBeLessThan(b.value!);
    expect(d.children).toHaveLength(3);
    expect(root.value).toBe(b.value);
  });

  it('"Kötü sıralama": no pruning without ordering, pruning with it', () => {
    const p = pos('bad-order');
    expect(runTraining(p.state, 'alphabeta', 2, false).stats.prunedChildren).toBe(0);
    expect(runTraining(p.state, 'alphabeta', 2, true).stats.prunedChildren).toBeGreaterThan(0);
  });

  it('"Oyun sonu" has terminal leaves', () => {
    const run = runTraining(pos('endgame').state, 'alphabeta', 3, false);
    expect(run.events.some((e) => e.type === 'leaf' && e.reason === 'terminal')).toBe(true);
  });

  for (const p of TRAINING_POSITIONS) {
    for (const depth of [2, 3]) {
      it(`${p.name} depth ${depth}: minimax ≥ alpha-beta, no overflow, all events explained`, () => {
        const mm = runTraining(p.state, 'minimax', depth, false);
        const ab = runTraining(p.state, 'alphabeta', depth, false);
        const abo = runTraining(p.state, 'alphabeta', depth, true);
        expect(mm.overflow || ab.overflow).toBe(false);
        expect(mm.stats.nodes).toBeGreaterThanOrEqual(ab.stats.nodes);
        expect(mm.value).toBe(ab.value);
        expect(abo.value).toBe(ab.value);
        const { nodes } = buildTree(ab.events);
        const info = {
          kindOf: (id: number) => nodes.get(id)!.kind,
          moveOf: (id: number) => nodes.get(id)!.move,
          isRoot: (id: number) => nodes.get(id)!.depth === 0,
        };
        for (const e of ab.events) expect(explain(e, info).length).toBeGreaterThan(10);
        // layout contains every visited node + every pruned slot
        const layout = layoutTree(ab.events, { rowGap: 100 });
        expect(layout.nodes.filter((n) => n.id !== null)).toHaveLength(ab.stats.nodes);
        expect(layout.nodes.filter((n) => n.id === null)).toHaveLength(ab.stats.prunedChildren);
      });
    }
  }
});

describe('training replay', () => {
  it('back = recompute: snapshot at i is the same however we got there', () => {
    const run = runTraining(pos('slide11').state, 'alphabeta', 2, false);
    const forward = run.events.map((_, i) => snapshotAt(run.events, i));
    for (let i = run.events.length - 1; i >= 0; i--) {
      expect(snapshotAt(run.events, i)).toEqual(forward[i]);
    }
    const last = forward[forward.length - 1];
    expect(last.visited).toBe(run.stats.nodes);
    expect(last.prunedCount).toBe(run.stats.prunedChildren);
  });

  it('every node position is reachable from the root', () => {
    const p = pos('endgame');
    const run = runTraining(p.state, 'alphabeta', 3, false);
    for (const path of pathsFromRoot(run.events).values())
      expect(() => stateAt(p.state, path)).not.toThrow();
  });
});

describe('exact values and bounds (slides 10–13)', () => {
  it('every node not marked as a bound has its minimax value; bounds hold', () => {
    let marked = 0;
    for (const p of TRAINING_POSITIONS)
      for (const depth of [2, 3])
        for (const ordering of [false, true]) {
          const { events } = runTraining(p.state, 'alphabeta', depth, ordering);
          const bounds = boundsOf(events);
          const paths = pathsFromRoot(events);
          for (const n of buildTree(events).nodes.values()) {
            if (n.reason !== null) continue;
            const s = stateAt(p.state, paths.get(n.id)!);
            const exact = minimax(s, { depth: depth - n.depth, evaluator: evaluate('E1') }).value;
            const b = bounds.get(n.id);
            if (b) marked++;
            if (b === 'atMost') expect(exact).toBeLessThanOrEqual(n.value!);
            else if (b === 'atLeast') expect(exact).toBeGreaterThanOrEqual(n.value!);
            else expect(n.value).toBe(exact);
          }
        }
    expect(marked).toBeGreaterThan(0);
  });

  it('the pruned node of slide 11 is explained as a bound, not as exact', () => {
    const { events } = runTraining(pos('slide11').state, 'alphabeta', 2, false);
    const { root, nodes } = buildTree(events);
    const c = root!.children[1];
    const exit = events.find((e) => e.type === 'exit' && e.nodeId === c.id)!;
    const bounds = boundsOf(events);
    const text = explain(exit, {
      kindOf: (id) => nodes.get(id)!.kind,
      moveOf: (id) => nodes.get(id)!.move,
      isRoot: (id) => nodes.get(id)!.depth === 0,
      boundOf: (id) => bounds.get(id),
    });
    expect(text).toContain('en fazla');
    expect(text).not.toContain('Bu düğümün kesin değeri');
  });
});
