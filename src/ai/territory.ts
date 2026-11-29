// "Solving Problems by Searching" slides: breadth-first search.
// One BFS from each penguin; a step = one sliding move. A tile belongs to the
// penguin that can reach it in fewer moves (ties are neutral).
import { DIRS, idx, inBounds, type GameState, type Player } from '../engine';

export function bfsDistances(s: GameState, p: Player): Int16Array {
  const n = s.size;
  const dist = new Int16Array(n * n).fill(-1);
  const me = s.pos[p];
  const opp = s.pos[p === 'blue' ? 'red' : 'blue'];
  const oppI = idx(opp.r, opp.c, n);
  const start = idx(me.r, me.c, n);
  dist[start] = 0;
  const queue = [start];
  for (let h = 0; h < queue.length; h++) {
    const cur = queue[h];
    const r0 = Math.floor(cur / n);
    const c0 = cur % n;
    for (const [dr, dc] of DIRS) {
      let r = r0 + dr;
      let c = c0 + dc;
      while (inBounds(r, c, n)) {
        const i = idx(r, c, n);
        if (s.broken[i] || i === oppI || i === start) break;
        if (dist[i] === -1) {
          dist[i] = dist[cur] + 1;
          queue.push(i);
        }
        r += dr;
        c += dc;
      }
    }
  }
  return dist;
}

export interface Territory {
  /** Per tile: 1 = red, -1 = blue, 0 = neutral/unreachable, 2 = broken or occupied. */
  owner: Int8Array;
  red: number;
  blue: number;
}

export function territory(s: GameState): Territory {
  const n = s.size;
  const db = bfsDistances(s, 'blue');
  const dr = bfsDistances(s, 'red');
  const owner = new Int8Array(n * n);
  let red = 0;
  let blue = 0;
  const bI = idx(s.pos.blue.r, s.pos.blue.c, n);
  const rI = idx(s.pos.red.r, s.pos.red.c, n);
  for (let i = 0; i < n * n; i++) {
    if (s.broken[i] || i === bI || i === rI) {
      owner[i] = 2;
      continue;
    }
    const a = db[i] < 0 ? Infinity : db[i];
    const b = dr[i] < 0 ? Infinity : dr[i];
    if (b < a) {
      owner[i] = 1;
      red++;
    } else if (a < b) {
      owner[i] = -1;
      blue++;
    }
  }
  return { owner, red, blue };
}
