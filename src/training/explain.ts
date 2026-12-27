// Section 8.5: one Turkish sentence for every trace event.
import type { NodeKind, TraceEvent } from '../ai/trace';
import { coordName, WIN, type Move } from '../engine';

export const fmtV = (v: number | null): string => {
  if (v === null) return '?';
  if (v === Infinity) return '∞';
  if (v === -Infinity) return '−∞';
  if (Math.abs(v) > WIN / 2) return v > 0 ? '+∞ (AI kazanır)' : '−∞ (AI kaybeder)';
  return `${v > 0 ? '+' : v < 0 ? '−' : ''}${Math.abs(v)}`;
};

const moveName = (m: Move | null) =>
  m ? `${coordName(m.from)} → ${coordName(m.to)}` : 'Başlangıç';

/**
 * Slides 10–13: a node that ends outside its (α, β) window only has a bound, not an exact
 * value: v ≤ α means "at most v", v ≥ β means "at least v". Leaves are always exact.
 */
export function boundsOf(events: TraceEvent[]): Map<number, 'atMost' | 'atLeast'> {
  const open = new Map<number, { alpha: number | null; beta: number | null }>();
  const out = new Map<number, 'atMost' | 'atLeast'>();
  for (const e of events) {
    if (e.type === 'enter') open.set(e.nodeId, { alpha: e.alpha, beta: e.beta });
    else if (e.type === 'leaf') open.delete(e.nodeId);
    else if (e.type === 'exit') {
      const w = open.get(e.nodeId);
      if (!w) continue;
      if (w.alpha !== null && e.value <= w.alpha) out.set(e.nodeId, 'atMost');
      else if (w.beta !== null && e.value >= w.beta) out.set(e.nodeId, 'atLeast');
    }
  }
  return out;
}

/** `kindOf` tells whether a node is MAX or MIN; `moveOf` gives the move that led to it. */
export function explain(
  e: TraceEvent,
  info: {
    kindOf: (id: number) => NodeKind;
    moveOf: (id: number) => Move | null;
    isRoot: (id: number) => boolean;
    boundOf?: (id: number) => 'atMost' | 'atLeast' | undefined;
  },
): string {
  switch (e.type) {
    case 'enter': {
      const where = e.move
        ? `${moveName(e.move)} hamlesinden sonraki pozisyona`
        : 'Başlangıç pozisyonuna';
      if (e.kind === 'MAX') {
        return e.alpha === null
          ? `${where} bakıyorum. Sıra AI'da (MAX), en yüksek puanı arar.`
          : `${where} bakıyorum. Sıra AI'da (MAX). Şu an α=${fmtV(e.alpha)}, β=${fmtV(e.beta)}.`;
      }
      return `${where} bakıyorum. Sıra oyuncuda (MIN), AI'ın puanını en aza indirmeye çalışır.`;
    }
    case 'leaf':
      if (e.reason === 'terminal') {
        const loser = info.kindOf(e.nodeId) === 'MAX' ? 'AI' : 'Oyuncu';
        return `Oyun bitti: ${loser} hamle yapamıyor → ${fmtV(e.value)}.`;
      }
      if (e.reason === 'tt')
        return `Bu pozisyonu daha önce hesaplamıştım (transposition table) → ${fmtV(e.value)}.`;
      return `Derinlik sınırına geldim. Eval: AI'ın ${e.my} hamlesi, oyuncunun ${e.opp} hamlesi var → ${fmtV(e.value)}.`;
    case 'update':
      if (info.kindOf(e.nodeId) === 'MAX') {
        return e.alpha !== e.value
          ? `Daha iyi bir seçenek buldum: ${fmtV(e.value)}.`
          : `Daha iyi bir seçenek buldum: ${fmtV(e.value)}. Artık bu düğüm en az ${fmtV(e.value)} (α=${fmtV(e.alpha)}).`;
      }
      return e.beta !== e.value
        ? `Oyuncu daha iyi bir cevap buldu: ${fmtV(e.value)}.`
        : `Oyuncu daha iyi bir cevap buldu: ${fmtV(e.value)}. Bu düğüm en fazla ${fmtV(e.value)} (β=${fmtV(e.beta)}).`;
    case 'prune': {
      const n = e.skippedMoves.length;
      return e.kind === 'MIN'
        ? `Bu düğüm en fazla ${fmtV(e.value)} olabilir ama MAX'ın elinde zaten ${fmtV(e.alpha)} var. Kalan ${n} seçeneğe bakmama gerek yok ✂️`
        : `Bu düğüm en az ${fmtV(e.value)} olabilir ama MIN'in elinde zaten ${fmtV(e.beta)} var. Kalan ${n} seçeneğe bakmama gerek yok ✂️`;
    }
    case 'exit':
      if (info.isRoot(e.nodeId)) {
        return `Arama bitti. Kökün değeri ${fmtV(e.value)}: AI ${moveName(e.bestMove)} oynar.`;
      }
      switch (info.boundOf?.(e.nodeId)) {
        case 'atMost':
          return `Bu düğümün değeri en fazla ${fmtV(e.value)} (sınır, kesin değer değil). MAX'ın elinde zaten en az bu kadar iyisi var. Yukarıya bildiriyorum.`;
        case 'atLeast':
          return `Bu düğümün değeri en az ${fmtV(e.value)} (sınır, kesin değer değil). MIN'in elinde zaten en az bu kadar iyisi var. Yukarıya bildiriyorum.`;
      }
      return `Bu düğümün kesin değeri ${fmtV(e.value)}. Yukarıya bildiriyorum.`;
  }
}
