// The single game store: screen, settings, history and AI bookkeeping.
import { create } from 'zustand';
import { LEVELS, type LevelId } from '../ai/levels';
import type { SearchResult } from '../ai/search';
import type { SearchStats } from '../ai/stats';
import {
  applyMelt,
  initialMeltState,
  initialState,
  isTerminal,
  randomMelt,
  result,
  swapColors,
  type GameState,
  type Move,
  type Player,
} from '../engine';
import { ghostSequences } from '../ai/ghosts';
import { ghostTimeline, type GhostSpeed, type GhostTimeline } from './ghostTimeline';
import { cancelSearch, requestSearch, resetAI, SearchCancelled, SearchFailed } from './aiClient';
import { fallbackMove } from '../ai/fallback';

export type Screen = 'menu' | 'game' | 'training';
/** ai = you vs the AI, hotseat = two humans, arena = AI vs AI (you watch). */
export type Opponent = 'ai' | 'hotseat' | 'arena';
/** classic = the deterministic game, melt = cracked tiles melt at random (slides 32–33). */
export type GameMode = 'classic' | 'melt';
export const BOARD_SIZES = [6, 7, 8, 9] as const;

export interface Prefs {
  mode: GameMode;
  size: number;
  /** The level that plays blue in the AI vs AI arena. */
  blueLevel: LevelId;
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
  const def: Prefs = {
    mode: 'classic',
    size: 7,
    blueLevel: 'imparator',
    mindPanel: true,
    ghosts: true,
    ghostSpeed: 'normal',
    territory: false,
  };
  try {
    return sanitizePrefs(def, JSON.parse(localStorage.getItem(PREFS_KEY) ?? '{}'));
  } catch {
    return def;
  }
}

/**
 * Stored prefs come from an older version or a hand-edited localStorage: keep only values
 * the game can use. An unknown level id would make the worker throw (the AI never moves).
 */
export function sanitizePrefs(def: Prefs, raw: unknown): Prefs {
  if (!raw || typeof raw !== 'object') return def;
  const r = raw as Record<string, unknown>;
  const bool = (k: 'mindPanel' | 'ghosts' | 'territory') =>
    typeof r[k] === 'boolean' ? (r[k] as boolean) : def[k];
  return {
    mode: r.mode === 'classic' || r.mode === 'melt' ? r.mode : def.mode,
    size: (BOARD_SIZES as readonly unknown[]).includes(r.size) ? (r.size as number) : def.size,
    blueLevel:
      typeof r.blueLevel === 'string' && Object.hasOwn(LEVELS, r.blueLevel)
        ? (r.blueLevel as LevelId)
        : def.blueLevel,
    mindPanel: bool('mindPanel'),
    ghosts: bool('ghosts'),
    ghostSpeed:
      r.ghostSpeed === 'slow' || r.ghostSpeed === 'normal' || r.ghostSpeed === 'fast'
        ? r.ghostSpeed
        : def.ghostSpeed,
    territory: bool('territory'),
  };
}

/**
 * Undo (vs the AI): length of the history after going back to the previous position where
 * it was the player's (blue) turn, or 0 when there is nothing to undo.
 */
export function undoTarget(history: GameState[]): number {
  let n = history.length - 1;
  while (n > 0 && history[n - 1].toMove !== 'blue') n--;
  return n;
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
  /** Melt mode: tiles that melted, with the move number after which they melted. */
  melts: { ply: number; tile: number }[];
  /** AI vs AI arena: games won by each side since the arena was opened. */
  arenaScore: Record<Player, number>;
  seed: number;
  /** Bumped on every new game; async work from an older game is ignored. */
  gameId: number;

  setScreen: (s: Screen) => void;
  setLevel: (l: LevelId) => void;
  setFirst: (p: Player) => void;
  togglePref: (k: 'mindPanel' | 'ghosts' | 'territory') => void;
  setGhostSpeed: (v: GhostSpeed) => void;
  setPref: <K extends 'mode' | 'size' | 'blueLevel'>(k: K, v: Prefs[K]) => void;
  /** Melt mode: roll the dice for the pending chance event. */
  resolveMelt: () => void;
  /** Arena: count the finished game once. */
  recordArenaResult: (winner: Player, gameId: number) => void;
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

let arenaCounted = -1;

function savePrefs(prefs: Prefs): void {
  try {
    localStorage.setItem(PREFS_KEY, JSON.stringify(prefs));
  } catch {
    // ignore
  }
}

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
  melts: [],
  arenaScore: { blue: 0, red: 0 },
  seed: 1,
  gameId: 0,

  setScreen: (screen) => set({ screen }),
  setLevel: (level) => set({ level }),
  setFirst: (first) => set({ first }),
  ghost: null,
  setGhostSpeed: (v) => {
    const prefs = { ...get().prefs, ghostSpeed: v };
    savePrefs(prefs);
    set({ prefs });
  },
  togglePref: (k) => {
    const prefs = { ...get().prefs, [k]: !get().prefs[k] };
    savePrefs(prefs);
    set({ prefs });
  },
  setPref: (k, v) => {
    const prefs = { ...get().prefs, [k]: v };
    savePrefs(prefs);
    set({ prefs });
  },

  resolveMelt: () => {
    const st = get();
    const s = current(st);
    if (!s.meltPending || isTerminal(s)) return;
    const tile = randomMelt(s);
    set({
      history: [...st.history.slice(0, -1), applyMelt(s, tile)],
      melts: [...st.melts, { ply: s.ply, tile }],
    });
  },

  recordArenaResult: (w, gameId) => {
    if (arenaCounted === gameId) return;
    arenaCounted = gameId;
    set((s) => ({ arenaScore: { ...s.arenaScore, [w]: s.arenaScore[w] + 1 } }));
  },

  startGame: (opponent = get().opponent) => {
    cancelSearch();
    resetAI();
    const seed = (Math.random() * 2 ** 31) | 0;
    set((s) => ({
      screen: 'game',
      opponent,
      history: [
        s.prefs.mode === 'melt'
          ? initialMeltState(s.prefs.size, s.first, seed)
          : initialState(s.prefs.size, s.first),
      ],
      melts: [],
      // The score runs while the arena stays open ("next game"); a new arena from the
      // menu (maybe with other levels) starts from 0:0.
      arenaScore:
        opponent === 'arena' && s.opponent === 'arena' && s.screen === 'game'
          ? s.arenaScore
          : { blue: 0, red: 0 },
      moves: [],
      thinking: false,
      ghost: null,
      progress: null,
      lastSearch: null,
      lastSearchState: null,
      aiMoves: [],
      seed,
      gameId: s.gameId + 1,
    }));
  },

  playMove: (m) => {
    const s = current(get());
    if (isTerminal(s) || s.meltPending) return;
    set((st) => ({ history: [...st.history, result(s, m)], moves: [...st.moves, m] }));
  },

  undo: () => {
    const st = get();
    if (!LEVELS[st.level].undo || st.opponent !== 'ai') return;
    cancelSearch();
    // Go back to the previous position where it was the player's (blue) turn.
    const n = undoTarget(st.history);
    if (n <= 0) return;
    // history[n - 1] (ply n − 1) already contains the melt that happened after move n − 1.
    const melts = st.melts.filter((x) => x.ply <= n - 1);
    set({
      history: st.history.slice(0, n),
      moves: st.moves.slice(0, n - 1),
      thinking: false,
      ghost: null,
      progress: null,
      // The last search belongs to a position that was taken back.
      lastSearch: null,
      lastSearchState: null,
      aiMoves: st.aiMoves.filter((r) => r.ply < n - 1),
      melts,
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
    const aiTurn = st.opponent === 'arena' || (st.opponent === 'ai' && s.toMove === 'red');
    if (st.thinking || !aiTurn || isTerminal(s) || s.meltPending) return;
    const gameId = st.gameId;
    // The search always plays red (MAX). In the arena blue is played on the mirrored board;
    // only red's thinking is shown in the Mind Panel.
    const isRed = s.toMove === 'red';
    const level = isRed ? st.level : st.prefs.blueLevel;
    const view = isRed ? s : swapColors(s);
    set({ thinking: true, progress: null });
    const t0 = performance.now();
    try {
      const res = await requestSearch(view, level, 'summary', st.seed + s.ply, (depth, stats) => {
        if (get().gameId === gameId && isRed) set({ progress: { depth, stats } });
      });
      const wait = Math.max(MIN_THINK_MS, minMs) - (performance.now() - t0);
      if (wait > 0) await new Promise((r) => setTimeout(r, wait));
      if (get().gameId !== gameId || !res.move) return;
      if (!isRed) {
        set({ thinking: false, progress: null });
        get().playMove(res.move);
        return;
      }
      // Layer 3: replay real sequences from the trace before the real move (section 8.3).
      // Only for the alpha-beta family: an MCTS tree has no trace and expectiminimax lines
      // run through chance nodes.
      const treeSearch = res.algorithm !== 'mcts' && res.algorithm !== 'expectiminimax';
      if (get().prefs.ghosts && treeSearch) {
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
      if (e instanceof SearchCancelled) return;
      if (!(e instanceof SearchFailed)) throw e;
      // The worker crashed: play a simple legal move instead of waiting forever (and
      // instead of asking the same crashing search again). The panel keeps no search.
      console.error('AI search failed, playing a fallback move:', e.message);
      if (get().gameId !== gameId) return;
      const move = fallbackMove(view);
      set({ thinking: false, progress: null });
      if (move) get().playMove(move);
    } finally {
      if (get().gameId === gameId) set({ thinking: false });
    }
  },
}));
