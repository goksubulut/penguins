# Penguin Meltdown

İki penguenin eriyen bir buz tabakası üzerinde birbirini hapsetmeye çalıştığı, sıra tabanlı
bir tarayıcı oyunu. AI rakibin ana algoritması **alpha-beta pruning** (SENG 465, Adversarial Search).

- Tasarım ve geliştirme planı: [`docs/PLAN.md`](docs/PLAN.md)
- Yapılacaklar ve durum: [`docs/TODO.md`](docs/TODO.md)

## Kurallar (kısaca)

- 7×7 buz tahtası. Mavi (sen) sol üstte, kırmızı (AI) sağ altta başlar.
- Sırası gelen penguen 8 yönden birinde, satrançtaki vezir gibi düz kayar (kırık karo, diğer penguen ya da kenar durdurur).
- Kalkılan karo kırılır.
- Sırası geldiğinde hiç hamlesi olmayan penguen suya düşer ve kaybeder.

## Seviyeler

| Seviye       | Algoritma                                                                                                |
| ------------ | -------------------------------------------------------------------------------------------------------- |
| 🐣 Yavru     | Minimax, derinlik 2 (Geri Al açık)                                                                       |
| 🐧 Penguen   | Alpha-beta, derinlik 4                                                                                   |
| 👑 İmparator | Alpha-beta + iterative deepening (1,5 sn) + move ordering + transposition table, ağırlıklı doğrusal eval |

## Geliştirme

```bash
npm install
```

```bash
npm run dev        # geliştirme sunucusu
```

```bash
npm test           # motor ve AI testleri (Vitest)
```

```bash
npm run build      # üretim derlemesi (dist/)
```

```bash
npm run bench      # minimax / alpha-beta / +ordering / +TT karşılaştırması → docs/bench.csv
```

```bash
npm run selfplay   # İmparator vs Penguen, 20 oyun
```

```bash
npm run assets     # hangi tasarım dosyaları geldi, hangileri hâlâ placeholder
```

## Tasarım dosyaları

Tasarımcının ham dosyaları `design/originals/` klasöründe durur (oyuna dahil edilmez). Oyunun kullandığı
küçültülmüş, saydam WebP dosyaları bir script ile üretilir:

```bash
python3 scripts/import_assets.py --preview
```

Script her dosya için:

- JPG'lerin içine gömülü "sahte saydamlık" dama desenini siler (desenin ızgarası ve tonları görselden otomatik bulunur),
- oyunun beklediği boyuta küçültür (raster @2x), penguen pozlarının hepsini aynı kadrajla kırpar (ayak hizası kaymasın diye),
- kare şeritlerini ayrı karelere böler (`tile_crack_1.webp`, `fx_splash_1.webp`, …),
- sonucu `public/assets/<klasör>/` altına yazar ve `design/preview.png` önizlemesini üretir.

Dosya adları plandaki gibi olmalı (Bölüm 4). Dosya adı doğruysa oyun onu otomatik kullanır; olmayan her
dosyanın yerine kodla çizilmiş bir placeholder görünür. Gereken: `pip install pillow numpy scipy`.

```
design/originals/   ham dosyalar (PNG/JPG, herhangi bir boyut)
public/assets/
  characters/   penguin_*.webp
  tiles/        tile_*, path_dot, board_frame
  fx/           fx_*
  backgrounds/  bg_*
  ui/           logo, card_level_*, badge_*, howto_*, title_*, panel_frame, modal_frame, btn_texture
  icons/        icon_*.svg   (viewBox 0 0 24 24, fill=currentColor)
  theme.json    renk tokenları ve yazı tipleri
```

## Kod yapısı

```
src/engine/   oyun kuralları (saf TS, slayt 4'teki adlarla)
src/ai/       minimax, alpha-beta, ordering, TT, iterative deepening, eval, BFS bölge, trace, worker
src/state/    oyun deposu (Zustand) + AI worker istemcisi
src/ui/       ekranlar, bileşenler, varlık manifesti, tema, strings.ts (tüm metinler)
tests/        Vitest testleri
scripts/      bench, selfplay, assets
```

Oyunun adı yalnızca `src/ui/strings.ts` içindeki `GAME_NAME` sabitinde tutulur.
