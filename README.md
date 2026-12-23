# Penguin Meltdown

İki penguenin eriyen bir buz tabakası üzerinde birbirini hapsetmeye çalıştığı, sıra tabanlı
bir tarayıcı oyunu. AI rakibin ana algoritması **alpha-beta pruning** (SENG 465, Adversarial Search);
yanında **Monte Carlo tree search** ile oynayan bir rakip ve şanslı **Erime modu** için
**expectiminimax** var.

### ▶ Oyna: **https://goksubulut.github.io/penguins/**

(Masaüstü tarayıcı, 1280×720 ve üzeri.)

![Oyun ekranı: tahta ve AI Zihin Paneli](docs/screenshots/game.webp)

- Rapor (algoritmalar, slayt–kod eşleşmesi, benchmark): [`docs/RAPOR.md`](docs/RAPOR.md)
- Oyun ve kod rehberi (kurallar, modlar, algoritmalar, teknolojiler, sunum soruları): [`docs/OYUN_REHBERI.md`](docs/OYUN_REHBERI.md)
- Tasarım ve geliştirme planı: [`docs/PLAN.md`](docs/PLAN.md) · Yapılacaklar ve durum: [`docs/TODO.md`](docs/TODO.md)

## Özellikler

- **Dört seviye:** 🐣 Yavru (minimax), 🐧 Penguen (alpha-beta), 🦭 Fok (MCTS / UCT), 👑 İmparator (alpha-beta + iterative deepening + move ordering + transposition table + ağırlıklı doğrusal eval)
- **Erime modu 🎲 (şanslı oyun):** çatlak karolardan biri her tur sonunda rastgele erir, üstündeki penguen batar. AI **expectiminimax** ile oynar; arama ağacında şans düğümleri daire olarak, her erime ihtimaliyle birlikte görünür
- **Fok (MCTS):** değerlendirme fonksiyonu yok; 1,5 saniyede ~20.000 oyunu sonuna kadar oynar. Zihin Paneli en çok denenen hamleleri (N) ve kazanma oranlarını (U/N) gösterir, tahtada **MCTS ısı haritası** açılabilir
- **AI vs AI arenası:** iki seviyeyi (örn. MCTS'e karşı alpha-beta) birbirine karşı oynatıp skoru izle
- **Tahta boyutu:** 6×6, 7×7, 8×8, 9×9
- **AI Zihin Paneli:** AI'ın kaç durum düşündüğü, kaç dalı budadığı, kaç hamle ileriyi gördüğü, puanı ve "Kim önde?" çizgisi; **"Minimax ile karşılaştır"** butonu aynı pozisyonu minimax ile de çözüp farkı gösterir
- **Arama ağacı:** kök ve ilk iki seviye, α/β değerleri, budanan dallar (✂️) ve seçilen yol (yeşil); bir düğümün üzerine gelince o hamle tahtada önizlenir
- **Hayalet Penguenler:** AI hamlesini oynamadan önce aramada gerçekten baktığı dizileri yarı saydam penguenlerle oynatır; budanan dala giren hayalet kırmızı yanıp söner
- **Bölge haritası:** BFS ile her karonun hangi penguene daha yakın olduğunu boyar
- **Eğitim Modu:** 4×4 tahtada alpha-beta'yı (ya da minimax'ı) olay olay, Türkçe açıklamalarla adım adım gösterir; "Slayt 11" pozisyonu derste gösterilen budamanın birebir karşılığıdır
- Ekranda görünen her şey AI'ın **gerçekten** hesapladığı şeydir: görselleştirmeler aramanın kaydını (trace) okur

|                                                      |                                                             |
| ---------------------------------------------------- | ----------------------------------------------------------- |
| ![Menü](docs/screenshots/menu.webp)                  | ![Hayalet penguenler](docs/screenshots/ghosts.gif)          |
| Menü                                                 | Hayalet Penguenler: AI'ın gerçek aramasının tekrarı         |
| ![Eğitim Modu](docs/screenshots/training.webp)       | ![Minimax ile karşılaştırma](docs/screenshots/compare.webp) |
| Eğitim Modu: slayt 11'deki budama                    | Aynı hamle, çok daha az düğümle                             |
| ![Ağaç önizleme](docs/screenshots/tree-preview.webp) | ![Bölge haritası](docs/screenshots/territory.webp)          |
| Ağaçtaki bir hamlenin tahtada önizlemesi             | Bölge haritası (BFS)                                        |
| ![Erime modu](docs/screenshots/melt.webp)            | ![MCTS](docs/screenshots/mcts.webp)                         |
| Erime modu: expectiminimax ağacında şans düğümleri   | Fok (MCTS): en çok denenen hamleler ve ısı haritası         |

## Kurallar (kısaca)

- 7×7 buz tahtası (menüden 6×6–9×9). Mavi (sen) sol üstte, kırmızı (AI) sağ altta başlar.
- Sırası gelen penguen 8 yönden birinde, satrançtaki vezir gibi düz kayar (kırık karo, diğer penguen ya da kenar durdurur).
- Kalkılan karo kırılır.
- Sırası geldiğinde hiç hamlesi olmayan penguen suya düşer ve kaybeder.
- **Erime modu:** 💧 işaretli çatlak karolardan biri her tur sonunda (iki hamlede bir) eşit ihtimalle erir. Eriyen karonun üstündeki penguen batar ve kaybeder. Çatlaklar simetrik dağıtılır.

## Seviyeler

| Seviye       | Algoritma                                                                                                |
| ------------ | -------------------------------------------------------------------------------------------------------- |
| 🐣 Yavru     | Minimax, derinlik 2 (Geri Al açık)                                                                       |
| 🐧 Penguen   | Alpha-beta, derinlik 4                                                                                   |
| 🦭 Fok       | Monte Carlo tree search, UCT (1,5 sn), değerlendirme fonksiyonu yok                                      |
| 👑 İmparator | Alpha-beta + iterative deepening (1,5 sn) + move ordering + transposition table, ağırlıklı doğrusal eval |

Erime modunda Yavru, Penguen ve İmparator aynı ayarlarla **expectiminimax** oynar (şans düğümlerinin
arasında alpha-beta budaması sürer); Fok erimeyi her simülasyonda zarla örnekler.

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
npm run arena -- 10 fok imparator --melt --size 7   # AI vs AI, sonuçlar istenirse --csv docs/arena.csv
```

```bash
npm run tune       # E4 ağırlık ayarı (self-play) → docs/tuning.csv
```

```bash
npm run charts     # rapor grafikleri → docs/charts/*.svg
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
