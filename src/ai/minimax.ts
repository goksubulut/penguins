// Slides 6–8: depth-limited MINIMAX. MAX = red (AI), MIN = blue (player).
import { actions, isTerminal, result, utility, type GameState, type Move } from '../engine';
import { kindOf, SearchContext, type RootResult } from './context';
import type { Evaluator } from './evaluate';
import { emptyStats, type SearchStats } from './stats';
import { Trace } from './trace';

export interface MinimaxOptions {
  depth: number;
  evaluator: Evaluator;
  stats?: SearchStats;
  trace?: Trace;
  deadline?: number | null;
}

export function minimax(s: GameState, o: MinimaxOptions): RootResult {
  const ctx = new SearchContext(
    o.depth,
    o.evaluator,
    o.stats ?? emptyStats(),
    o.trace ?? new Trace('off'),
    o.deadline ?? null,
  );
  const rootChildren: RootResult['rootChildren'] = [];
  const value = minimaxValue(ctx, s, 0, -1, null, rootChildren);
  ctx.stats.depth = Math.max(ctx.stats.depth, o.depth);
  const pv = ctx.pv[0] ?? [];
  return { move: pv[0] ?? null, value, pv, rootChildren };
}

/** MINIMAX(s) = UTILITY if terminal, EVAL if cutoff, else max/min over ACTIONS(s). */
function minimaxValue(
  ctx: SearchContext,
  s: GameState,
  depth: number,
  parentId: number,
  move: Move | null,
  rootChildren: RootResult['rootChildren'] | null,
): number {
  ctx.tick();
  const id = ctx.nextId++;
  const kind = kindOf(s);
  ctx.stats.nodes++;
  ctx.pv[depth] = [];
  ctx.trace.emit(
    { type: 'enter', nodeId: id, parentId, move, depth, kind, alpha: null, beta: null },
    depth,
  );

  let v: number;
  let best: Move | null = null;
  if (isTerminal(s)) {
    v = utility(s, 'red');
    ctx.trace.emit({ type: 'leaf', nodeId: id, value: v, reason: 'terminal' }, depth);
  } else if (ctx.isCutoff(depth)) {
    v = ctx.leafEval(s, id, depth);
  } else {
    v = kind === 'MAX' ? -Infinity : Infinity;
    for (const m of actions(s)) {
      const cv = minimaxValue(ctx, result(s, m), depth + 1, id, m, null);
      if (rootChildren) rootChildren.push({ move: m, value: cv });
      if (kind === 'MAX' ? cv > v : cv < v) {
        v = cv;
        best = m;
        ctx.setPv(depth, m);
        ctx.trace.emit({ type: 'update', nodeId: id, value: v, alpha: null, beta: null }, depth);
      }
    }
  }
  ctx.trace.emit({ type: 'exit', nodeId: id, value: v, bestMove: best }, depth);
  return v;
}
