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

/** `kindOf` tells whether a node is MAX or MIN; `moveOf` gives the move that led to it. */
export function explain(
  e: TraceEvent,
  info: {
    kindOf: (id: number) => NodeKind;
    moveOf: (id: number) => Move | null;
    isRoot: (id: number) => boolean;
  },
): string {
  switch (e.type) {
    case 'enter': {
      const where = e.move ? `${moveName(e.move)} hamlesinden sonraki` : 'Başlangıç';
      if (e.kind === 'MAX') {
        return e.alpha === null
          ? `${where} pozisyonuna bakıyorum. Sıra AI'da (MAX), en yüksek puanı arar.`
          : `${where} pozisyonuna bakıyorum. Sıra AI'da (MAX). Şu an α=${fmtV(e.alpha)}, β=${fmtV(e.beta)}.`;
      }
      return `${where} pozisyonuna bakıyorum. Sıra oyuncuda (MIN), AI'ın puanını en aza indirmeye çalışır.`;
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
        return e.alpha === null
          ? `Daha iyi bir seçenek buldum: ${fmtV(e.value)}.`
          : `Daha iyi bir seçenek buldum: ${fmtV(e.value)}. Artık bu düğüm en az ${fmtV(e.value)} (α=${fmtV(e.alpha)}).`;
      }
      return e.beta === null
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
      return `Bu düğümün kesin değeri ${fmtV(e.value)}. Yukarıya bildiriyorum.`;
  }
}
