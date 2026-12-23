// Slides 28–31: Monte Carlo tree search with the UCT selection policy.
//
// Every iteration has the four steps of slide 29:
//   1. SELECTION       walk down the tree, picking the child with the highest UCB1 value
//                      UCB1(n) = U(n)/N(n) + C · sqrt( ln N(parent) / N(n) )   (slide 30)
//   2. EXPANSION       add one untried move as a new child
//   3. SIMULATION      play the game to the end (playout policy below)
//   4. BACK-PROPAGATION update N(n) and U(n) on the way back up
// The move played is the root child with the most playouts (slide 31). No evaluation
// function is needed: the only knowledge is the rules of the game.
//
// Melt mode: the tree is "open loop". A chance event is not a node: every iteration rolls
// the dice again while it walks down, so a node's statistics average over all the melts
// that can happen on the way to it. That is why legality is checked on every visit.
import {
  actions,
  applyMelt,
  countMoves,
  idx,
  isTerminal,
  mulberry32,
  other,
  randomMelt,
  result,
  winner,
  type GameState,
  type Move,
  type Player,
} from '../engine';
import { now } from './context';
import { emptyStats, type SearchStats } from './stats';

export type PlayoutPolicy = 'random' | 'greedy';

export interface MctsOptions {
  timeMs: number;
  /** Stop after this many iterations (tests and benchmarks; 0 = only the clock). */
  maxIterations?: number;
  /** Exploration constant C of UCB1 (√2 in the textbook). */
  c?: number;
  playout?: PlayoutPolicy;
  seed?: number;
  stats?: SearchStats;
  onProgress?: (stats: SearchStats, best: Move | null) => void;
}

export interface MctsChild {
  move: Move;
  visits: number;
  /** Playouts the AI (red) won after this move. */
  wins: number;
}

export interface MctsResult {
  move: Move | null;
  /** Win rate of the chosen move for the AI, 0..1. */
  winRate: number;
  children: MctsChild[];
  iterations: number;
  treeSize: number;
}

interface MNode {
  move: Move | null;
  /** Index of the destination tile: identifies the move (the start tile is the penguin's). */
  key: number;
  parent: MNode | null;
  children: MNode[];
  /** N(n): playouts through this node. */
  visits: number;
  /** U(n): playouts won by the player who made `move`. */
  wins: number;
  mover: Player;
}

export function mcts(root: GameState, o: MctsOptions): MctsResult {
  const C = o.c ?? Math.SQRT2;
  const rnd01 = (() => {
    const r = mulberry32((o.seed ?? 1) ^ root.h1);
    return () => r() / 4294967296;
  })();
  const stats = o.stats ?? emptyStats();
  const policy = o.playout ?? 'greedy';
  const deadline = now() + o.timeMs;
  const n = root.size;
  const top: MNode = {
    move: null,
    key: -1,
    parent: null,
    children: [],
    visits: 0,
    wins: 0,
    mover: other(root.toMove),
  };
  let treeSize = 1;
  let iterations = 0;
  let lastReport = now();

  const bestChild = () =>
    top.children.reduce<MNode | null>((b, c) => (!b || c.visits > b.visits ? c : b), null);

  while (true) {
    if (o.maxIterations && iterations >= o.maxIterations) break;
    // The clock is checked every 64 iterations; at least one iteration always runs.
    if ((iterations & 63) === 0 && iterations > 0) {
      const t = now();
      if (!o.maxIterations && t > deadline) break;
      if (o.onProgress && t - lastReport > 200) {
        lastReport = t;
        stats.playouts = iterations;
        stats.nodes = treeSize;
        const b = bestChild();
        o.onProgress(stats, b?.move ?? null);
      }
    }
    iterations++;

    // 1–2. Selection and expansion.
    let s = root;
    let node = top;
    let depth = 0;
    while (true) {
      s = rollChance(s, rnd01);
      if (isTerminal(s)) break;
      const legal = actions(s);
      const keys = new Set(legal.map((m) => idx(m.to.r, m.to.c, n)));
      const known = new Set<number>();
      let pick: MNode | null = null;
      let bestU = -Infinity;
      const lnN = Math.log(Math.max(1, node.visits));
      for (const ch of node.children) {
        if (!keys.has(ch.key)) continue; // open loop: a melt made this move impossible
        known.add(ch.key);
        const u = ch.wins / ch.visits + C * Math.sqrt(lnN / ch.visits);
        if (u > bestU) {
          bestU = u;
          pick = ch;
        }
      }
      const untried = legal.filter((m) => !known.has(idx(m.to.r, m.to.c, n)));
      if (untried.length > 0) {
        const m = untried[Math.floor(rnd01() * untried.length)];
        const child: MNode = {
          move: m,
          key: idx(m.to.r, m.to.c, n),
          parent: node,
          children: [],
          visits: 0,
          wins: 0,
          mover: s.toMove,
        };
        node.children.push(child);
        treeSize++;
        s = result(s, m);
        node = child;
        depth++;
        break;
      }
      s = result(s, pick!.move!);
      node = pick!;
      depth++;
    }
    if (depth > stats.depth) stats.depth = depth;

    // 3. Simulation.
    const w = playout(s, policy, rnd01);

    // 4. Back-propagation.
    for (let x: MNode | null = node; x; x = x.parent) {
      x.visits++;
      if (x.mover === w) x.wins++;
    }
  }

  stats.playouts = iterations;
  stats.nodes = treeSize;
  const best = bestChild();
  const red = root.toMove === 'red';
  const children = top.children
    .map((c) => ({ move: c.move!, visits: c.visits, wins: red ? c.wins : c.visits - c.wins }))
    .sort((a, b) => b.visits - a.visits);
  return {
    move: best?.move ?? null,
    winRate: best && best.visits ? best.wins / best.visits : 0,
    children,
    iterations,
    treeSize,
  };
}

function rollChance(s: GameState, rnd: () => number): GameState {
  return s.meltPending && !s.sunk ? applyMelt(s, randomMelt(s, rnd)) : s;
}

/**
 * Slide 29, SIMULATION. 'random': uniformly random moves (the textbook version).
 * 'greedy': still random, but from 3 sampled moves the one that leaves the opponent
 * the fewest moves is taken (a cheap, common "heavy playout" that makes playouts
 * look more like real games).
 */
function playout(s: GameState, policy: PlayoutPolicy, rnd: () => number): Player {
  while (true) {
    s = rollChance(s, rnd);
    if (isTerminal(s)) return winner(s);
    const ms = actions(s);
    let m = ms[Math.floor(rnd() * ms.length)];
    if (policy === 'greedy' && ms.length > 1) {
      let bestN = countMoves(result(s, m), other(s.toMove));
      for (let k = 0; k < 2; k++) {
        const c = ms[Math.floor(rnd() * ms.length)];
        const cn = countMoves(result(s, c), other(s.toMove));
        if (cn < bestN) {
          bestN = cn;
          m = c;
        }
      }
    }
    s = result(s, m);
  }
}
