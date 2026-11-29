// The single game store: screen, settings, history and AI bookkeeping.
import { create } from 'zustand';
import { LEVELS, type LevelId } from '../ai/levels';
import type { SearchResult } from '../ai/search';
import type { SearchStats } from '../ai/stats';
import {
  initialState,
  isTerminal,
  result,
  type GameState,
  type Move,
  type Player,
} from '../engine';
import { ghostSequences } from '../ai/ghosts';
import { ghostTimeline, type GhostSpeed, type GhostTimeline } from './ghostTimeline';
import { cancelSearch, requestSearch, resetAI, SearchCancelled } from './aiClient';

export type Screen = 'menu' | 'game' | 'training';
export type Opponent = 'ai' | 'hotseat';

export interface Prefs {
  mindPanel: boolean;
  ghosts: boolean;
  ghostSpeed: GhostSpeed;
  territory: boolean;
}

export interface AiMoveRecord {
  ply: number;
  value: number;
  stats: SearchStats;
}

/** How long the slide animation of a move takes (ms). Shared with the Board. */
export const slideMs = (m: Move): number => 160 + 70 * m.dist;
/** The AI always "thinks" at least this long (section 3.2). */
const MIN_THINK_MS = 400;

const PREFS_KEY = 'penguin-meltdown:prefs';
function loadPrefs(): Prefs {
  const def: Prefs = { mindPanel: true, ghosts: true, ghostSpeed: 'normal', territory: false };
  try {
    return { ...def, ...JSON.parse(localStorage.getItem(PREFS_KEY) ?? '{}') };
  } catch {
    return def;
  }
}

interface GameStore {
  screen: Screen;
  level: LevelId;
  first: Player;
  opponent: Opponent;
  prefs: Prefs;
  history: GameState[];
  moves: Move[];
  thinking: boolean;
  /** Live iterative-deepening progress while thinking. */
  progress: { depth: number; stats: SearchStats } | null;
  lastSearch: SearchResult | null;
  /** The position the last AI search was run on. */
  lastSearchState: GameState | null;
  aiMoves: AiMoveRecord[];
  seed: number;
  /** Bumped on every new game; async work from an older game is ignored. */
  gameId: number;

  setScreen: (s: Screen) => void;
  setLevel: (l: LevelId) => void;
  setFirst: (p: Player) => void;
  togglePref: (k: 'mindPanel' | 'ghosts' | 'territory') => void;
  setGhostSpeed: (v: GhostSpeed) => void;
  /** Ghost replay currently on the board (null = none). */
  ghost: { timeline: GhostTimeline; root: GameState; key: number } | null;
  startGame: (opponent?: Opponent) => void;
  playMove: (m: Move) => void;
  undo: () => void;
  toMenu: () => void;
  /** Ask the worker for a move; waits at least `minMs` (≥ 400 ms) before playing it. */
  runAI: (minMs?: number) => Promise<void>;
}

export const current = (s: { history: GameState[] }): GameState => s.history[s.history.length - 1];

export const useGame = create<GameStore>((set, get) => ({
  screen: 'menu',
  level: 'penguen',
  first: 'blue',
  opponent: 'ai',
  prefs: loadPrefs(),
  history: [initialState(7, 'blue')],
  moves: [],
  thinking: false,
  progress: null,
  lastSearch: null,
  lastSearchState: null,
  aiMoves: [],
  seed: 1,
  gameId: 0,

  setScreen: (screen) => set({ screen }),
  setLevel: (level) => set({ level }),
  setFirst: (first) => set({ first }),
  ghost: null,
  setGhostSpeed: (v) => {
    const prefs = { ...get().prefs, ghostSpeed: v };
    try {
      localStorage.setItem(PREFS_KEY, JSON.stringify(prefs));
    } catch {
      // ignore
    }
    set({ prefs });
  },
  togglePref: (k) => {
    const prefs = { ...get().prefs, [k]: !get().prefs[k] };
    try {
      localStorage.setItem(PREFS_KEY, JSON.stringify(prefs));
    } catch {
      // ignore
    }
    set({ prefs });
  },

  startGame: (opponent = get().opponent) => {
    cancelSearch();
    resetAI();
    set((s) => ({
      screen: 'game',
      opponent,
      history: [initialState(7, s.first)],
      moves: [],
      thinking: false,
      ghost: null,
      progress: null,
      lastSearch: null,
      lastSearchState: null,
      aiMoves: [],
      seed: (Math.random() * 2 ** 31) | 0,
      gameId: s.gameId + 1,
    }));
  },

  playMove: (m) => {
    const s = current(get());
    if (isTerminal(s)) return;
    set((st) => ({ history: [...st.history, result(s, m)], moves: [...st.moves, m] }));
  },

  undo: () => {
    const st = get();
    if (!LEVELS[st.level].undo || st.opponent !== 'ai') return;
    cancelSearch();
    // Go back to the previous position where it was the player's (blue) turn.
    let n = st.history.length - 1;
    while (n > 0 && st.history[n - 1].toMove !== 'blue') n--;
    if (n <= 0) return;
    set({
      history: st.history.slice(0, n),
      moves: st.moves.slice(0, n - 1),
      thinking: false,
      ghost: null,
      progress: null,
      aiMoves: st.aiMoves.filter((r) => r.ply < n - 1),
      gameId: st.gameId + 1,
    });
  },

  toMenu: () => {
    cancelSearch();
    set((s) => ({
      screen: 'menu',
      thinking: false,
      ghost: null,
      progress: null,
      gameId: s.gameId + 1,
    }));
  },

  runAI: async (minMs = 0) => {
    const st = get();
    const s = current(st);
    if (st.thinking || st.opponent !== 'ai' || s.toMove !== 'red' || isTerminal(s)) return;
    const gameId = st.gameId;
    set({ thinking: true, progress: null });
    const t0 = performance.now();
    try {
      const res = await requestSearch(s, st.level, 'summary', st.seed, (depth, stats) => {
        if (get().gameId === gameId) set({ progress: { depth, stats } });
      });
      const wait = Math.max(MIN_THINK_MS, minMs) - (performance.now() - t0);
      if (wait > 0) await new Promise((r) => setTimeout(r, wait));
      if (get().gameId !== gameId || !res.move) return;
      // Layer 3: replay real sequences from the trace before the real move (section 8.3).
      if (get().prefs.ghosts) {
        const tl = ghostTimeline(
          ghostSequences(res.trace),
          [res.move, ...res.pv.slice(1)],
          get().prefs.ghostSpeed,
        );
        if (tl.sequences.length > 0) {
          set({ ghost: { timeline: tl, root: s, key: Date.now() } });
          await new Promise((r) => setTimeout(r, tl.total));
          if (get().gameId !== gameId) return;
          set({ ghost: null });
        }
      }
      set((g) => ({
        thinking: false,
        progress: null,
        lastSearch: res,
        lastSearchState: s,
        aiMoves: [...g.aiMoves, { ply: s.ply, value: res.value, stats: res.stats }],
      }));
      get().playMove(res.move);
    } catch (e) {
      if (!(e instanceof SearchCancelled)) throw e;
    } finally {
      if (get().gameId === gameId) set({ thinking: false });
    }
  },
}));
