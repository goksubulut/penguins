// Slides 32–33: EXPECTIMINIMAX, for games with chance (melt mode).
//
//   EXPECTIMINIMAX(s) = UTILITY(s)                          if IS-TERMINAL(s)
//                       max_a  EXPECTIMINIMAX(RESULT(s, a)) if TO-MOVE(s) = MAX
//                       min_a  EXPECTIMINIMAX(RESULT(s, a)) if TO-MOVE(s) = MIN
//                       Σ_r P(r) EXPECTIMINIMAX(RESULT(s, r)) if s is a CHANCE node
//
// MAX and MIN nodes still prune with alpha-beta (slides 10–13). A chance node needs the
// exact value of every outcome to take the average, so each outcome is searched with a
// fresh window (−∞, +∞): pruning never crosses a chance node.
// Only MAX/MIN plies count towards the depth limit; chance nodes are "free".
import {
  actions,
  applyMelt,
  isTerminal,
  meltOutcomes,
  result,
  utility,
  WIN,
  type GameState,
  type Move,
} from '../engine';
import { kindOf, now, SearchContext, type RootResult } from './context';
import type { Evaluator } from './evaluate';
import { orderMoves, sameMove } from './ordering';
import { emptyStats, Timeout, type SearchStats } from './stats';
import { Trace, type TraceMode } from './trace';

export interface ExpectiOptions {
  /** Number of MAX/MIN plies (chance nodes are not counted). */
  depth: number;
  evaluator: Evaluator;
  ordering?: boolean;
  rootFirst?: Move | null;
  /**
   * Search every root move with a full window, so `rootChildren` holds exact values
   * (not alpha-beta bounds). Needed for Yavru's random choice among equally good moves.
   */
  exactRoot?: boolean;
  /**
   * How a chance node combines its outcomes: 'average' (expectiminimax, the default), or
   * 'min' / 'max' = the melts always go against / for red (used to prove a certain result).
   */
  chance?: 'average' | 'min' | 'max';
  stats?: SearchStats;
  trace?: Trace;
  deadline?: number | null;
}

class ExpectiContext extends SearchContext {
  ordering = false;
  rootFirst: Move | null = null;
  exactRoot = false;
  chance: 'average' | 'min' | 'max' = 'average';
}

export function expectiminimax(s: GameState, o: ExpectiOptions): RootResult {
  const ctx = new ExpectiContext(
    o.depth,
    o.evaluator,
    o.stats ?? emptyStats(),
    o.trace ?? new Trace('off'),
    o.deadline ?? null,
  );
  ctx.ordering = !!o.ordering;
  ctx.rootFirst = o.rootFirst ?? null;
  ctx.exactRoot = !!o.exactRoot;
  ctx.chance = o.chance ?? 'average';
  const rootChildren: RootResult['rootChildren'] = [];
  const value = node(ctx, s, 0, 0, -Infinity, Infinity, -1, null, null, rootChildren);
  ctx.stats.depth = Math.max(ctx.stats.depth, o.depth);
  const pv = ctx.pv[0] ?? [];
  return { move: pv[0] ?? null, value, pv, rootChildren };
}

function node(
  ctx: ExpectiContext,
  s: GameState,
  depth: number,
  plies: number,
  alpha: number,
  beta: number,
  parentId: number,
  move: Move | null,
  melt: { tile: number; p: number } | null,
  rootChildren: RootResult['rootChildren'] | null,
): number {
  ctx.tick();
  const id = ctx.nextId++;
  const chance = !!s.meltPending && !s.sunk;
  const kind = chance ? 'CHANCE' : kindOf(s);
  ctx.stats.nodes++;
  ctx.pv[depth] = [];
  ctx.trace.emit(
    {
      type: 'enter',
      nodeId: id,
      parentId,
      move,
      depth,
      kind,
      alpha: chance ? null : alpha,
      beta: chance ? null : beta,
      ...(melt ? { melt: melt.tile, p: melt.p } : {}),
    },
    depth,
  );

  if (isTerminal(s)) {
    const v = utility(s, 'red');
    ctx.trace.emit({ type: 'leaf', nodeId: id, value: v, reason: 'terminal' }, depth);
    ctx.trace.emit({ type: 'exit', nodeId: id, value: v, bestMove: null }, depth);
    return v;
  }

  if (chance) {
    // Slide 32: the value of a chance node is the probability-weighted average.
    ctx.stats.chanceNodes++;
    const mode = ctx.chance;
    let v = mode === 'average' ? 0 : mode === 'min' ? Infinity : -Infinity;
    for (const o of meltOutcomes(s)) {
      const cv = node(
        ctx,
        applyMelt(s, o.tile),
        depth + 1,
        plies,
        -Infinity,
        Infinity,
        id,
        null,
        o,
        null,
      );
      if (mode === 'average') v += o.p * cv;
      else v = mode === 'min' ? Math.min(v, cv) : Math.max(v, cv);
    }
    ctx.trace.emit({ type: 'exit', nodeId: id, value: v, bestMove: null }, depth);
    return v;
  }

  if (ctx.isCutoff(plies)) {
    const v = ctx.leafEval(s, id, depth);
    ctx.trace.emit({ type: 'exit', nodeId: id, value: v, bestMove: null }, depth);
    return v;
  }

  const first = depth === 0 ? ctx.rootFirst : null;
  let moves = actions(s);
  if (ctx.ordering) moves = orderMoves(s, moves, null, first);
  else if (first) {
    const i = moves.findIndex((m) => sameMove(m, first));
    if (i > 0) moves = [moves[i], ...moves.slice(0, i), ...moves.slice(i + 1)];
  }

  let v = kind === 'MAX' ? -Infinity : Infinity;
  let best: Move | null = null;
  // exactRoot: the root's children get (−∞, +∞), so a pruned child never reports a bound
  // that merely equals the best value.
  const full = depth === 0 && ctx.exactRoot;
  for (let i = 0; i < moves.length; i++) {
    const m = moves[i];
    const cv = full
      ? node(ctx, result(s, m), depth + 1, plies + 1, -Infinity, Infinity, id, m, null, null)
      : node(ctx, result(s, m), depth + 1, plies + 1, alpha, beta, id, m, null, null);
    if (rootChildren) rootChildren.push({ move: m, value: cv });
    const improved = kind === 'MAX' ? cv > v : cv < v;
    if (improved) {
      v = cv;
      best = m;
      ctx.setPv(depth, m);
    }
    const cut = kind === 'MAX' ? v >= beta : v <= alpha;
    if (cut) {
      if (improved) ctx.trace.emit({ type: 'update', nodeId: id, value: v, alpha, beta }, depth);
      const skipped = moves.slice(i + 1);
      if (skipped.length) {
        ctx.stats.pruneEvents++;
        ctx.stats.prunedChildren += skipped.length;
        ctx.trace.emit(
          {
            type: 'prune',
            nodeId: id,
            kind: kind as 'MAX' | 'MIN',
            value: v,
            alpha,
            beta,
            skippedMoves: skipped,
          },
          depth,
        );
      }
      break;
    }
    if (kind === 'MAX') alpha = Math.max(alpha, v);
    else beta = Math.min(beta, v);
    if (improved) ctx.trace.emit({ type: 'update', nodeId: id, value: v, alpha, beta }, depth);
  }
  ctx.trace.emit({ type: 'exit', nodeId: id, value: v, bestMove: best }, depth);
  return v;
}

export interface ExpectiDeepeningOptions {
  timeMs: number;
  /** Upper bound on the depth (0 = no bound). */
  maxDepth: number;
  evaluator: Evaluator;
  ordering: boolean;
  /** See ExpectiOptions.exactRoot. */
  exactRoot?: boolean;
  stats: SearchStats;
  traceMode: TraceMode;
  onProgress?: (depth: number, res: RootResult, stats: SearchStats) => void;
}

/** Slide 22 applied to expectiminimax: deepen until the time is up. */
export function expectiDeepening(
  s: GameState,
  o: ExpectiDeepeningOptions,
): RootResult & { trace: Trace } {
  const deadline = now() + o.timeMs;
  const emptyTiles = s.broken.reduce((n, b) => n + (b ? 0 : 1), 0) - 2;
  const cap = o.maxDepth > 0 ? o.maxDepth : 64;
  const maxDepth = Math.max(1, Math.min(cap, emptyTiles + 1));
  let last: (RootResult & { trace: Trace }) | null = null;
  let prevBest: Move | null = null;
  for (let d = 1; d <= maxDepth; d++) {
    const trace = new Trace(o.traceMode);
    try {
      const res = expectiminimax(s, {
        depth: d,
        evaluator: o.evaluator,
        ordering: o.ordering,
        rootFirst: prevBest,
        exactRoot: o.exactRoot,
        stats: o.stats,
        trace,
        deadline: d === 1 ? null : deadline,
      });
      o.stats.depth = d;
      last = { ...res, trace, certain: false };
      prevBest = res.move;
      o.onProgress?.(d, res, o.stats);
      // Only a CERTAIN result stops early. A value near ±WIN is not proof: nested melt
      // chances can average a 99 % win past any threshold. So check it: search the same
      // depth again with every melt going the worst way for the side that seems to win.
      if (Math.abs(res.value) > WIN / 2) {
        const red = res.value > 0;
        const check = expectiminimax(s, {
          depth: d,
          evaluator: o.evaluator,
          ordering: o.ordering,
          chance: red ? 'min' : 'max',
          stats: o.stats,
          trace: new Trace('off'),
          deadline: d === 1 ? null : deadline,
        });
        if (red ? check.value > WIN / 2 : check.value < -WIN / 2) {
          last.certain = true;
          break;
        }
      }
    } catch (e) {
      if (e instanceof Timeout) break;
      throw e;
    }
  }
  return last!;
}
