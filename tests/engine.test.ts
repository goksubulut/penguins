import { describe, expect, it } from 'vitest';
import {
  actions,
  coordName,
  idx,
  initialState,
  isTerminal,
  makeState,
  mobility,
  mulberry32,
  result,
  utility,
  WIN,
} from '../src/engine';

describe('engine: initial state', () => {
  it('7x7 start gives each penguin 17 moves', () => {
    const s = initialState(7, 'blue');
    // right 6, down 6, diagonal 5 (red sits at the end of the diagonal)
    expect(actions(s)).toHaveLength(17);
    expect(mobility(s, 'red')).toBe(17);
  });

  it('coordinate names', () => {
    expect(coordName({ r: 0, c: 0 })).toBe('A1');
    expect(coordName({ r: 3, c: 6 })).toBe('G4');
  });
});

describe('engine: sliding', () => {
  it('broken tile blocks the slide (plan example)', () => {
    const s = makeState(7, { r: 3, c: 3 }, { r: 6, c: 6 }, 'blue', [{ r: 3, c: 5 }]);
    const right = actions(s).filter((m) => m.from.r === 3 && m.to.r === 3 && m.to.c > 3);
    expect(right.map((m) => m.to.c)).toEqual([4]);
    const upLeft = actions(s).filter((m) => m.to.r < 3 && m.to.c < 3 && m.to.r === m.to.c);
    expect(upLeft.map((m) => coordName(m.to))).toEqual(['C3', 'B2', 'A1']);
  });

  it('cannot pass over the other penguin or the edge', () => {
    const s = makeState(7, { r: 0, c: 0 }, { r: 0, c: 3 }, 'blue');
    const right = actions(s).filter((m) => m.to.r === 0);
    expect(right.map((m) => m.to.c)).toEqual([1, 2]);
    // nothing goes up or left from the corner
    expect(actions(s).every((m) => m.to.r >= 0 && m.to.c >= 0)).toBe(true);
  });
});

describe('engine: result', () => {
  it('breaks only the starting tile and switches turn', () => {
    const s = initialState(7, 'blue');
    const m = actions(s).find((a) => a.to.r === 0 && a.to.c === 4)!;
    const t = result(s, m);
    expect(t.broken[idx(0, 0, 7)]).toBe(1);
    for (let c = 1; c <= 4; c++) expect(t.broken[idx(0, c, 7)]).toBe(0);
    expect(t.pos.blue).toEqual({ r: 0, c: 4 });
    expect(t.toMove).toBe('red');
    expect(t.ply).toBe(1);
  });

  it('does not mutate the old state', () => {
    const s = initialState(7, 'blue');
    const snapshot = JSON.stringify({ ...s, broken: Array.from(s.broken) });
    result(s, actions(s)[3]);
    expect(JSON.stringify({ ...s, broken: Array.from(s.broken) })).toBe(snapshot);
  });
});

describe('engine: terminal & utility', () => {
  it('trapped player to move is terminal and loses', () => {
    // blue at A1 surrounded by broken tiles
    const s = makeState(4, { r: 0, c: 0 }, { r: 3, c: 3 }, 'blue', [
      { r: 0, c: 1 },
      { r: 1, c: 0 },
      { r: 1, c: 1 },
    ]);
    expect(isTerminal(s)).toBe(true);
    expect(utility(s, 'blue')).toBe(-(WIN - s.ply));
    expect(utility(s, 'red')).toBe(WIN - s.ply);
  });
});

describe('engine: hashing', () => {
  it('same state via different move orders → same hash; incremental = full', () => {
    // blue: A1 -> A2, red: D4 -> D3, blue A2 -> B2 ... vs construct directly
    let s = initialState(4, 'blue');
    const go = (r: number, c: number) => {
      const m = actions(s).find((a) => a.to.r === r && a.to.c === c)!;
      s = result(s, m);
    };
    go(1, 0); // blue A1->A2
    go(2, 3); // red D4->D3
    const direct = makeState(4, { r: 1, c: 0 }, { r: 2, c: 3 }, 'blue', [
      { r: 0, c: 0 },
      { r: 3, c: 3 },
    ]);
    expect(s.hash).toBe(direct.hash);
    const other = makeState(4, { r: 1, c: 0 }, { r: 2, c: 3 }, 'red', [
      { r: 0, c: 0 },
      { r: 3, c: 3 },
    ]);
    expect(other.hash).not.toBe(direct.hash);
  });
});

describe('engine: random games', () => {
  it('1000 random games end within N²−2 moves', () => {
    const rnd = mulberry32(42);
    for (let g = 0; g < 1000; g++) {
      const n = g % 2 ? 7 : 4;
      let s = initialState(n, g % 3 ? 'blue' : 'red');
      while (!isTerminal(s)) {
        const as = actions(s);
        s = result(s, as[rnd() % as.length]);
        // recompute from scratch to check incremental hash
        expect(s.ply).toBeLessThanOrEqual(n * n - 2);
      }
      const full = makeState(
        n,
        s.pos.blue,
        s.pos.red,
        s.toMove,
        [...s.broken].flatMap((b, i) => (b ? [{ r: Math.floor(i / n), c: i % n }] : [])),
        s.ply,
      );
      expect(full.hash).toBe(s.hash);
    }
  });
});
