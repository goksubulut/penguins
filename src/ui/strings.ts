// All UI text lives here (section 11.8). The game name is a single constant.
import type { LevelId } from '../ai/levels';

export const GAME_NAME = 'Penguin Meltdown';

export const LEVEL_TEXT: Record<
  LevelId,
  { name: string; emoji: string; algo: string; blurb: string }
> = {
  yavru: {
    name: 'Yavru',
    emoji: '🐣',
    algo: 'Minimax, 2 hamle derinlik',
    blurb: 'Yeni yumurtadan çıktı. İki hamle ileriyi görür, bazen şaşırır.',
  },
  penguen: {
    name: 'Penguen',
    emoji: '🐧',
    algo: 'Alpha-beta, 4 hamle derinlik',
    blurb: 'Dört hamle ileriyi hesaplar ve işe yaramayan dalları hiç düşünmez.',
  },
  imparator: {
    name: 'İmparator',
    emoji: '👑',
    algo: 'Alpha-beta + iterative deepening, 1,5 sn',
    blurb: 'Süresi bitene kadar derinleşir, hesapladığını unutmaz. Kolay kolay kaybetmez.',
  },
  fok: {
    name: 'Fok',
    emoji: '🦭',
    algo: 'Monte Carlo tree search (UCT), 1,5 sn',
    blurb:
      'Puan hesaplamaz. Binlerce oyunu sonuna kadar rastgele oynar, en çok kazandıran hamleyi seçer.',
  },
};

/** Melt mode: every level except Fok switches to expectiminimax (slides 32–33). */
export const LEVEL_MELT_ALGO: Record<LevelId, string> = {
  yavru: 'Expectiminimax, 2 hamle derinlik',
  penguen: 'Expectiminimax + alpha-beta, 4 hamle',
  imparator: 'Expectiminimax + iterative deepening, 1,5 sn',
  fok: 'MCTS (UCT), erimeyi zarla örnekler',
};

/** Rough chance that red wins, from an expectiminimax value (a mix of ±WIN and small evals). */
export const winChance = (v: number, win = 10_000): number =>
  Math.max(0, Math.min(1, (v / win + 1) / 2));

/** +1,5 / −0,5 / 0: decimal comma and minus sign like the search tree below it. */
export const fmtScore = (v: number): string => {
  const r = Math.round(v * 10) / 10;
  return `${r > 0 ? '+' : r < 0 ? '−' : ''}${Math.abs(r).toLocaleString('tr-TR')}`;
};

export const S = {
  menu: {
    kicker: 'SENG 465 · Adversarial Search',
    eyebrow: 'Buz üstünde bir strateji oyunu',
    deck: 'Eriyen buzun üstünde iki penguen. Biri sensin; diğeri her hamlede binlerce olasılığı tartıp dallarını budayan bir yapay zekâ.',
    opponent: 'Seçilen rakip',
    firstMove: 'İlk hamle',
    credits: 'by Göksu Bulut & Zeynep Yağmur Tokmakcı',
    chooseLevel: 'Rakibini seç',
    whoStarts: 'Kim başlasın?',
    me: 'Ben',
    ai: 'AI',
    play: 'Oyna',
    training: 'Eğitim Modu',
    howto: 'Nasıl Oynanır',
    hotseat: 'İki kişilik (test)',
    mode: 'Mod',
    modes: { classic: 'Klasik', melt: 'Erime 🎲' },
    modeHint: {
      classic: 'Şans yok: her şey iki penguenin hamlelerine bağlı.',
      melt: 'Çatlak karolar her tur sonunda rastgele erir. Üstünde duran batar!',
    },
    size: 'Tahta',
    arena: 'AI vs AI',
    arenaHint: 'İki yapay zekâyı birbirine karşı oynat, sen izle.',
    arenaBlue: 'Mavi',
    arenaRed: 'Kırmızı',
    watch: 'İzle',
  },
  howto: {
    title: 'Nasıl Oynanır',
    steps: [
      'Penguenini 8 yönden birinde, istediğin kadar düz kaydır.',
      'Kalktığın karo çatlar ve bir daha kullanılamaz.',
      'Sırası geldiğinde hamlesi kalmayan penguen suya düşer!',
    ],
    melt: 'Erime modu: 💧 işaretli çatlak karolardan biri her tur sonunda (iki hamlede bir) rastgele erir. Hepsinin ihtimali eşit. Eriyen karonun üstündeki penguen batar ve kaybeder.',
    close: 'Anladım',
  },
  game: {
    yourTurn: 'Senin sıran',
    aiThinking: 'AI düşünüyor…',
    blueTurn: 'Mavinin sırası',
    redTurn: 'Kırmızının sırası',
    move: 'Hamle',
    undo: 'Geri Al',
    restart: 'Yeniden Başla',
    menu: 'Menü',
    mindPanel: 'Zihin Paneli',
    ghosts: 'Hayalet Penguenler',
    ghostSpeed: 'Hayalet hızı',
    speeds: { slow: 'Yavaş', normal: 'Normal', fast: 'Hızlı' },
    territory: 'Bölge haritası',
    melting: 'Buz eriyor… 🎲',
    melted: (tile: string) => `${tile} eridi!`,
    cracksLeft: (n: number) => `💧 ${n} çatlak`,
    arenaTurn: (who: string) => `${who} düşünüyor…`,
    arenaScore: 'Skor',
    heat: 'MCTS ısı haritası',
  },
  mind: {
    title: 'AI Zihin Paneli',
    nodes: (n: string) => `${n} durum düşündüm`,
    pruned: (n: string) => `${n} dalı budadım ✂️`,
    depth: (n: string) => `${n} hamle ileriyi gördüm`,
    seconds: (n: string) => `${n} sn`,
    ttHits: (n: string) => `${n} kez hafızamdan hatırladım`,
    score: 'Puanım',
    waiting: 'İlk hamlemi bekle…',
    compare: 'Minimax ile karşılaştır',
    comparing: 'Minimax çalışıyor…',
    compareDepth: (d: number) => `Aynı pozisyon, ${d} hamle derinlik`,
    minimax: 'Minimax',
    alphabeta: 'Alpha-beta',
    sameMove: (p: number) => `Aynı hamle, %${p} daha az düşünerek`,
    tree: 'Arama ağacı',
    treeHint: 'Bir hamleye tıkla: oyuncunun cevapları açılır',
    treeMore: (n: number) => `+${n} hamle daha`,
    treePruned: (shown: number, total: number) =>
      `İlk iki seviyede ${shown} budanmış dal var (bütün aramada ${total.toLocaleString('tr-TR')})`,
    treeTT: 'hafızadan',
    sameValue: (p: number) => `Aynı puan, %${p} daha az düşünerek`,
    chanceNodes: (n: string) => `${n} şans düğümünün ortalamasını aldım 🎲`,
    meltOutcome: (tile: string, p: number) => `${tile} erir · %${Math.round(p * 100)}`,
    treeChance: 'Daire = şans düğümü. Değeri, olası erimelerin ihtimalle ağırlıklı ortalaması.',
    treeAverage: 'ortalama',
    winChance: 'Kazanma ihtimalim',
    expectNote: 'Expectiminimax: puan, zarın her sonucunun ortalamasıdır.',
    playouts: (n: string) => `${n} oyunu sonuna kadar oynadım`,
    mctsNodes: (n: string) => `${n} düğümlük ağaç`,
    mctsDepth: (n: string) => `${n} hamle derine indim`,
    mctsTitle: 'En çok denenen hamleler',
    mctsHint: 'Çubuk = o hamleden başlayan oyun sayısı (N). Yüzde = kazandığım oranı (U/N).',
    mctsPick: 'En çok denenen hamleyi oynarım (slayt 31).',
    comment: (v: number, decisive: boolean) =>
      decisive
        ? v > 0
          ? 'Kazandım, kaçış yok'
          : 'Kaybettim galiba…'
        : v <= -5
          ? 'Zor durumdayım'
          : v >= 5
            ? 'Öndeyim'
            : 'Dengeli',
  },
  end: {
    win: 'Kazandın!',
    lose: 'Suya düştün!',
    blueWins: 'Mavi kazandı!',
    redWins: 'Kırmızı kazandı!',
    totalMoves: 'Toplam hamle',
    totalNodes: "AI'ın düşündüğü durum",
    totalPruned: 'Budanan dal',
    maxDepth: 'En derin seviye',
    again: 'Tekrar Oyna',
    nextGame: 'Sonraki Oyun',
    arenaWins: (name: string) => `${name} kazandı!`,
    sank: 'Çatlak buz eridi, penguen battı! 🌊',
    changeLevel: 'Seviye Değiştir',
  },
  training: {
    title: 'Eğitim Modu',
    back: 'Menü',
    position: 'Hazır pozisyon',
    depth: 'Derinlik',
    algorithm: 'Algoritma',
    minimax: 'Minimax',
    alphabeta: 'Alpha-beta',
    ordering: 'Move ordering',
    rewind: 'Başa sar',
    stepBack: 'Geri',
    step: 'Adım',
    play: 'Oynat',
    pause: 'Duraklat',
    speed: 'Hız',
    speeds: ['0,5', '1', '2'],
    perSec: 'olay/sn',
    visited: (k: number, n: number) => `Ziyaret edilen düğüm: ${k} / ${n}`,
    pruned: (n: number) => `Budanan: ${n} ✂️`,
    compare: (mm: number, ab: number) =>
      `Aynı pozisyonda minimax ${mm}, alpha-beta ${ab} düğüme bakıyor`,
    event: (i: number, n: number) => `Adım ${i} / ${n}`,
    overflow: 'Trace 5.000 olay sınırını aştı; ağacın bir kısmı gösterilmiyor.',
    keys: 'Kısayollar: → adım, ← geri, boşluk oynat, Home/End başa/sona',
  },
  // Section 13: English puns, kept in English on purpose.
  puns: {
    waddle: 'Waddle I Do Now?',
    slip: 'Slip Happens',
    coldFeet: 'Cold Feet',
    noFloe: 'No Floe Zone',
  },
};
