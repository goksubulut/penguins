// Slides 10–13: ALPHA-BETA-SEARCH.
// Slide 13: α = the value of the best choice found so far for MAX ("at least"),
//           β = the value of the best choice found so far for MIN ("at most").
import { actions, isTerminal, result, utility, type GameState, type Move } from '../engine';
import { kindOf, SearchContext, type RootResult } from './context';
import type { Evaluator } from './evaluate';
import { orderMoves, sameMove } from './ordering';
import { emptyStats, type SearchStats } from './stats';
import { Trace } from './trace';
import type { TranspositionTable } from './transposition';

export interface AlphaBetaOptions {
  depth: number;
  evaluator: Evaluator;
  /** Slides 14–15: move ordering on/off. */
  ordering?: boolean;
  /** Slide 16: transposition table (null = off). */
  tt?: TranspositionTable | null;
  /** Move tried first at the root (previous iterative-deepening best, slide 22). */
  rootFirst?: Move | null;
  stats?: SearchStats;
  trace?: Trace;
  deadline?: number | null;
}

class ABContext extends SearchContext {
  ordering = false;
  tt: TranspositionTable | null = null;
  rootFirst: Move | null = null;
}

export function alphaBeta(s: GameState, o: AlphaBetaOptions): RootResult {
  const ctx = new ABContext(
    o.depth,
    o.evaluator,
    o.stats ?? emptyStats(),
    o.trace ?? new Trace('off'),
    o.deadline ?? null,
  );
  ctx.ordering = !!o.ordering;
  ctx.tt = o.tt ?? null;
  ctx.rootFirst = o.rootFirst ?? null;
  const rootChildren: RootResult['rootChildren'] = [];
  // Root: α = −∞, β = +∞
  const value = abValue(ctx, s, 0, -Infinity, Infinity, -1, null, rootChildren);
  ctx.stats.depth = Math.max(ctx.stats.depth, o.depth);
  const pv = ctx.pv[0] ?? [];
  return { move: pv[0] ?? null, value, pv, rootChildren };
}

function abValue(
  ctx: ABContext,
  s: GameState,
  depth: number,
  alpha: number,
  beta: number,
  parentId: number,
  move: Move | null,
  rootChildren: RootResult['rootChildren'] | null,
): number {
  ctx.tick();
  const id = ctx.nextId++;
  const kind = kindOf(s);
  ctx.stats.nodes++;
  ctx.pv[depth] = [];
  ctx.trace.emit({ type: 'enter', nodeId: id, parentId, move, depth, kind, alpha, beta }, depth);

  if (isTerminal(s)) {
    const v = utility(s, 'red');
    ctx.trace.emit({ type: 'leaf', nodeId: id, value: v, reason: 'terminal' }, depth);
    ctx.trace.emit({ type: 'exit', nodeId: id, value: v, bestMove: null }, depth);
    return v;
  }
  if (ctx.isCutoff(depth)) {
    const v = ctx.leafEval(s, id, depth);
    ctx.trace.emit({ type: 'exit', nodeId: id, value: v, bestMove: null }, depth);
    return v;
  }

  const remaining = ctx.depthLimit - depth;
  const entry = ctx.tt?.get(s.hash);
  if (entry && depth > 0 && entry.depth >= remaining) {
    const hit =
      entry.flag === 'EXACT' ||
      (entry.flag === 'LOWER' && entry.value >= beta) ||
      (entry.flag === 'UPPER' && entry.value <= alpha);
    if (hit) {
      ctx.stats.ttHits++;
      ctx.trace.emit({ type: 'leaf', nodeId: id, value: entry.value, reason: 'tt' }, depth);
      ctx.trace.emit(
        { type: 'exit', nodeId: id, value: entry.value, bestMove: entry.bestMove },
        depth,
      );
      if (entry.bestMove) ctx.pv[depth] = [entry.bestMove];
      return entry.value;
    }
  }

  // Slides 14–15: try the most promising moves first.
  const hint = entry?.bestMove ?? null;
  const first = depth === 0 ? ctx.rootFirst : null;
  const moves = ctx.ordering
    ? orderMoves(s, actions(s), hint, first)
    : hintFirst(actions(s), hint, first);

  const alpha0 = alpha;
  const beta0 = beta;
  let v = kind === 'MAX' ? -Infinity : Infinity;
  let best: Move | null = null;
  for (let i = 0; i < moves.length; i++) {
    const m = moves[i];
    const cv = abValue(ctx, result(s, m), depth + 1, alpha, beta, id, m, null);
    if (rootChildren) rootChildren.push({ move: m, value: cv });
    const improved = kind === 'MAX' ? cv > v : cv < v;
    if (improved) {
      v = cv;
      best = m;
      ctx.setPv(depth, m);
    }
    if (kind === 'MAX') {
      // MAX node: v ≥ β → MIN above will never allow this, prune.
      if (v >= beta) {
        if (improved) ctx.trace.emit({ type: 'update', nodeId: id, value: v, alpha, beta }, depth);
        prune(ctx, id, depth, kind, v, alpha, beta, moves.slice(i + 1));
        break;
      }
      alpha = Math.max(alpha, v);
    } else {
      // MIN node: v ≤ α → MAX above already has something better, prune.
      if (v <= alpha) {
        if (improved) ctx.trace.emit({ type: 'update', nodeId: id, value: v, alpha, beta }, depth);
        prune(ctx, id, depth, kind, v, alpha, beta, moves.slice(i + 1));
        break;
      }
      beta = Math.min(beta, v);
    }
    if (improved) ctx.trace.emit({ type: 'update', nodeId: id, value: v, alpha, beta }, depth);
  }

  if (ctx.tt) {
    const flag = v <= alpha0 ? 'UPPER' : v >= beta0 ? 'LOWER' : 'EXACT';
    ctx.tt.set(s.hash, { depth: remaining, value: v, flag, bestMove: best });
  }
  ctx.trace.emit({ type: 'exit', nodeId: id, value: v, bestMove: best }, depth);
  return v;
}

function prune(
  ctx: ABContext,
  nodeId: number,
  depth: number,
  kind: 'MAX' | 'MIN',
  value: number,
  alpha: number,
  beta: number,
  skippedMoves: Move[],
): void {
  if (skippedMoves.length === 0) return;
  ctx.stats.pruneEvents++;
  ctx.stats.prunedChildren += skippedMoves.length;
  ctx.trace.emit({ type: 'prune', nodeId, kind, value, alpha, beta, skippedMoves }, depth);
}

/** Without full ordering, only the hint moves (TT best / previous-iteration best) go first. */
function hintFirst(moves: Move[], ...hints: (Move | null)[]): Move[] {
  for (const h of [...hints].reverse()) {
    const i = moves.findIndex((m) => sameMove(m, h));
    if (i > 0) moves = [moves[i], ...moves.slice(0, i), ...moves.slice(i + 1)];
  }
  return moves;
}
