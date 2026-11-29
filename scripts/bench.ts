// Section 7.10: `npm run bench` — compares Minimax · Alpha-beta · +ordering · +ordering+TT
// at the same depth on 20 fixed positions. Output: docs/bench.csv
import { writeFileSync } from 'node:fs';
import { alphaBeta, emptyStats, evaluate, minimax, TranspositionTable } from '../src/ai';
import { TEST_POSITIONS } from '../src/ai/testPositions';
import { coordName, type Move } from '../src/engine';

const depth = Number(process.argv[2] ?? 6);
const E1 = evaluate('E1');
const fmt = (m: Move | null) => (m ? `${coordName(m.from)}-${coordName(m.to)}` : '-');

const variants = [
  {
    name: 'minimax',
    run: (s: Parameters<typeof minimax>[0], st: ReturnType<typeof emptyStats>) =>
      minimax(s, { depth, evaluator: E1, stats: st }),
  },
  {
    name: 'alphabeta',
    run: (s: Parameters<typeof minimax>[0], st: ReturnType<typeof emptyStats>) =>
      alphaBeta(s, { depth, evaluator: E1, stats: st }),
  },
  {
    name: 'alphabeta+ordering',
    run: (s: Parameters<typeof minimax>[0], st: ReturnType<typeof emptyStats>) =>
      alphaBeta(s, { depth, evaluator: E1, stats: st, ordering: true }),
  },
  {
    name: 'alphabeta+ordering+tt',
    run: (s: Parameters<typeof minimax>[0], st: ReturnType<typeof emptyStats>) =>
      alphaBeta(s, {
        depth,
        evaluator: E1,
        stats: st,
        ordering: true,
        tt: new TranspositionTable(),
      }),
  },
];

const rows = ['position,ply,variant,depth,move,value,nodes,pruned_children,tt_hits,time_ms'];
const totals = new Map<string, number>();
for (const { name, state } of TEST_POSITIONS) {
  const values = new Set<number>();
  for (const v of variants) {
    const st = emptyStats();
    const t0 = performance.now();
    const r = v.run(state, st);
    const ms = performance.now() - t0;
    values.add(r.value);
    totals.set(v.name, (totals.get(v.name) ?? 0) + st.nodes);
    rows.push(
      [
        name,
        state.ply,
        v.name,
        depth,
        fmt(r.move),
        r.value,
        st.nodes,
        st.prunedChildren,
        st.ttHits,
        ms.toFixed(1),
      ].join(','),
    );
  }
  if (values.size !== 1) console.error(`!! ${name}: variants disagree`, [...values]);
}
writeFileSync('docs/bench.csv', rows.join('\n') + '\n');
console.log(`depth ${depth} — total nodes over ${TEST_POSITIONS.length} positions:`);
const base = totals.get('minimax')!;
for (const [k, n] of totals)
  console.log(`  ${k.padEnd(24)} ${String(n).padStart(12)}  (${((100 * n) / base).toFixed(1)}%)`);
console.log('wrote docs/bench.csv');
