# Penguin Meltdown — TODO

Kaynak: [`docs/PLAN.md`](PLAN.md). Her aşamanın kabul kriterleri plandaki Bölüm 9'dan.
İşaretler: ✅ bitti · 🟡 kısmen · ⬜ yapılmadı · 🎨 tasarım bekliyor

## Aşama 0 — Kurulum ✅

- ✅ Vite + React + TypeScript, ESLint + Prettier, Vitest
- ✅ GitHub Actions → GitHub Pages (`.github/workflows/deploy.yml`, `main` push'unda yayın)
- ✅ `public/assets/` klasörleri + `theme.json` (Bölüm 4.7 değerleri)
- ✅ Varlık manifesti (`src/ui/assets/specs.ts`): Bölüm 4'teki her dosya için kayıt + placeholder
- ✅ Dosya `public/assets/<klasör>/<ad>.svg|png|webp` olarak gelince kod değişmeden kullanılır (`virtual:asset-list`)
- ✅ README
- ✅ GitHub Pages açıldı (Source: GitHub Actions, `github-pages` environment'ına `main` eklendi)
- ✅ Kabul: uygulama https://goksubulut.github.io/penguins/ adresinde yayında
- ✅ Kabul: `npm run dev`, `npm test`, `npm run build` sorunsuz

## Aşama 1 — Oyun motoru ✅

- ✅ `engine/`: `initialState`, `toMove`, `actions`, `result`, `isTerminal`, `utility`, `mobility`, Zobrist hash
- ✅ Bölüm 10.1 motor testleri (`tests/engine.test.ts`)
- ✅ 1.000 rastgele oyun hatasız, her biri ≤ N² − 2 hamle

## Aşama 2 — Oynanabilir oyun (placeholder grafikle) ✅

- ✅ Tahta, yasal hedef vurgusu (nabız), kayma yolu (hover), tıklayarak hamle, çatlama, bitiş modalı, Ana Menü
- ✅ İki kişilik mod (sadece geliştirmede / `?dev` ile görünür)
- ✅ Kabul: kurallara uygun oyun baştan sona oynanıyor (Playwright ile denendi)
- ✅ Kabul: yasal olmayan karoya tıklamak bir şey yapmıyor

## Aşama 3 — AI çekirdeği ✅

- ✅ Minimax, alpha-beta, E1, Web Worker, trace `off`/`summary`/`full`, Yavru ve Penguen seviyeleri
- ✅ Kabul: 20 test pozisyonunda minimax ve alpha-beta aynı puan (`tests/ai.test.ts`)
- ✅ Kabul: Penguen hamlesi < 1 sn, arayüz donmuyor (worker)
- ✅ Kabul: Yavru'da Geri Al

## Aşama 4 — İmparator seviyesi ve benchmark ✅

- ✅ Iterative deepening + zaman limiti, move ordering, transposition table, E4 (bölge BFS'i)
- ✅ `npm run bench` → `docs/bench.csv` (derinlik 6: hepsi aynı puan, düğüm sayısı her adımda azalıyor)
- ✅ Kabul: İmparator 1,5 sn + 100 ms içinde (self-play'de en fazla +28 ms)
- ✅ Kabul: İmparator, Penguen'e karşı 20/20 kazandı (`npm run selfplay`)
- ✅ E4 ağırlıkları self-play ile ayarlandı (`npm run tune`, `docs/tuning.csv`): w2 = 0,5 korundu, sonuç raporda

## Aşama 5 — Katman 1: Sayaçlar ✅

- ✅ Zihin Paneli iskeleti, sayaçlar, puan göstergesi + yorum, "Kim önde?" çizgisi
- ✅ Sayıların sıfırdan yukarı sayarak gelmesi
- ✅ "Minimax ile karşılaştır" butonu (ayrı worker'da; iki çubuk + "Aynı hamle, %91 daha az düşünerek")
- ✅ Kabul: panel kapalıyken AI hızı değişmiyor (arama hep worker'da ve aynı trace modunda; panel sadece çizimi etkiler)
- ✅ Kabul: panel sayıları bench ile aynı (`tests/ai.test.ts`: Penguen seviyesi = alpha-beta derinlik 4)

## Aşama 6 — Katman 2: Üst ağaç ✅

- ✅ `ai/tree.ts`: trace'ten ağacı kuran saf fonksiyon (Eğitim Modu da kullanacak) + testleri
- ✅ `TreeView`: kök + 2 seviye (summary trace'ten), en fazla 8 satır + "+N hamle daha" kutusu, tıklayınca açılma
- ✅ △ MAX / ▽ MIN / kare yaprak, α/β etiketi, budananlar gri kesikli + makas, seçilen yol yeşil
- ✅ Hover → AI'ın düşündüğü pozisyon tahtada hayalet penguenlerle önizlenir
- ✅ Beliriş animasyonu: düğümler arama sırasıyla ~1 sn'de belirir, en son yeşil yol yanar
- ✅ Kabul: ağaçtaki yeşil yol = AI'ın oynadığı hamle (`tests/tree.test.ts` + tarayıcıda kontrol)
- ✅ Kabul: budanan düğümler gri ve makas ikonlu; ilk iki seviyedeki sayı ≤ toplam sayaç (testte kontrol), panelde ikisi birlikte yazıyor
- Not: Düğüm şekli AIMA'daki gibi **sıranın kimde olduğuna** göre: 1. seviye (oyuncunun sırası) ▽, 2. seviye △. Planın 8.2'sindeki "cevaplar (MIN ▽)" ifadesi hamleyi yapanı kastediyor; 4.8'deki tabloya uyuldu.

## Aşama 7 — Katman 3: Hayalet Penguenler + Bölge haritası ✅

- ✅ `ai/ghosts.ts`: hayalet dizileri sadece trace'ten (AI seçeneği → oyuncu cevabı → AI'ın o cevaba en iyi karşılığı), en fazla 40 dizi
- ✅ AI'ın hamlesinden önce 4 dizi hayalet penguenlerle oynatılır (normal hızda ~2 sn), hayaletin kalktığı karo silik çatlak
- ✅ Budanan dala giren hayalet kırmızı yanıp söner
- ✅ Son oklar: AI'ın hamlesi düz kırmızı, beklediği cevap kesikli mavi; ardından gerçek penguen kayar
- ✅ Hız ayarı (Yavaş / Normal / Hızlı), tercih hatırlanır
- ✅ Bölge haritası (BFS, `ai/territory.ts`) + üst bar anahtarı
- ✅ Kabul: oynatılan her dizi trace'te gerçekten var (`tests/ghosts.test.ts`: ağaçta yolu var ve kurallara uygun)
- ✅ Kabul: katman kapalıyken AI beklemeden oynuyor (yalnızca Bölüm 3.2'deki 400 ms en kısa düşünme süresi kalıyor; tarayıcıda ~0,8 sn ölçüldü)
- ✅ Kabul: bölge haritası her hamleden sonra yeniden hesaplanıyor

## Aşama 8 — Eğitim Modu ✅

- ✅ `training/positions.ts`: 4 hazır 4×4 pozisyon (Başlangıç, Slayt 11, Kötü sıralama, Oyun sonu). Slayt 11 ve Kötü sıralama pozisyonları bir tarama scriptiyle bulundu
- ✅ `training/replay.ts`: trace `full` modunu olay olay oynatma (saf fonksiyon, ◀ Geri = bir önceki adımı yeniden hesapla)
- ✅ `training/explain.ts`: her olay için Türkçe açıklama cümlesi (plandaki şablonlar)
- ✅ `training/treeLayout.ts` + `TrainingTree`: tam ağaç, katmanlı, üretim sırasıyla; ziyaret edilmeyen düğümler silik, aktif düğüm sarı, budananlar kesikli kutu + makas, açık düğümlerde α/β etiketi, sonda yeşil yol
- ✅ Kontroller: Derinlik 2/3, Minimax/Alpha-beta, Move ordering, ⏮ Başa sar, ◀ Geri, ▶ Oynat/Duraklat (0,5 / 1 / 2 olay/sn), ▶ Adım, kaydırma çubuğu, klavye kısayolları
- ✅ Tahta, aktif düğümün pozisyonunu gösterir; sayaç şeridi (ziyaret / toplam, budanan, minimax vs alpha-beta düğüm sayısı)
- ✅ Kabul: "Slayt 11" pozisyonunda budama, slayttaki C düğümüne karşılık gelen yerde (kökün 2. çocuğu, ilk cevaptan sonra) oluyor (`tests/training.test.ts`)
- ✅ Kabul: ◀ Geri ile her adımda ağaç ve tahta doğru haline dönüyor (testte her adım ileri/geri karşılaştırıldı)
- ✅ Kabul: her pozisyonda ve her iki derinlikte minimax'ın düğüm sayısı ≥ alpha-beta'nınki
- ⬜ (İyi olur) "Sen tahmin et" alt modu

## Aşama 9 — Tasarımların entegrasyonu ✅

- ✅ `scripts/import_assets.py`: ham dosyalar → saydam, küçültülmüş WebP. Sahte dama desenini siler (ızgara + kare kare yerel ton tahmini, kapalı alanlar, yarı saydam parlamalar için color-to-alpha ve yumuşatma), penguen pozlarını tek kadrajla kırpar, kare şeritlerini böler. 90 MB ham dosya → ~2,5 MB
- ✅ 1. part (32 dosya): penguen pozları, hayaletler, karolar, arka planlar, tahta çerçevesi, su sıçraması, buz parçacıkları, kar tanesi, kayma yolu noktası
- ✅ 2. part (15 dosya): logo, seviye kartları, sıra rozetleri, Nasıl Oynanır görselleri, kazanma/kaybetme başlıkları, panel ve modal çerçeveleri (9-slice), buton dokusu
- ✅ 17 ikon: tasarımcının hayalet ikonu tarzında, tek renk çizgi SVG (`public/assets/icons`), CSS ile renklenir
- ✅ Tahta çerçevesi 9-slice; su sıçraması; menüde aurora + kar; hafif sallanan paralaks katmanları; boşta göz kırpma
- ✅ Kabul: Bölüm 4'teki tüm "Zorunlu" varlıklar oyunda görünüyor (`npm run assets`: zorunlu eksik 0)
- ✅ Kabul: Bölüm 13'teki espri metinleri doğru anlarda görünüyor

## Aşama 10 — Cila ve teslim ✅

- ✅ 1280×720, 1366×768, 1920×1080'de tüm ekranlar (taşma yok, konsolda hata yok); Zihin Paneli geniş ekranda büyüyor, Eğitim Modu sayaç şeridi okunur hale geldi
- ✅ Hayaletler tasarımdaki soluk renklerle görünmüyordu: opaklık %40 → %60 + hafif parıltı
- ✅ README: oyun linki, özellik listesi, 6 ekran görüntüsü + hayalet penguen GIF'i
- ✅ Rapor: [`docs/RAPOR.md`](RAPOR.md) — oyun tanımı, slayt–kod tablosu, algoritmalar, benchmark grafikleri (`npm run charts`), E4 ağırlık ayarı, testler, kapsam dışı
- 🟡 Kabul: Chrome'da (Chromium) 1366×768 ve 1920×1080 sorunsuz. **Firefox ve Safari bu ortamda denenemedi**, elle kontrol edilmeli
- ✅ Kabul: README'de oyun linki, özellik listesi ve en az 3 ekran görüntüsü var

## Aşama sonrası: menü yenileme ✅

- ✅ Ana menü editoryel bir düzenle yeniden tasarlandı: dergi kapağı gibi tipografik sol sütun (büyük Fraunces başlık, italik giriş, numaralı seviye listesi), sağda seçilen rakibin büyük çizimi ve açıklaması, üstte künye şeridi
- ✅ Sağ altta imza: "by Göksu Bulut & Zeynep Yağmur Tokmakcı"
- ✅ Türkçe karakter sorunu: Fredoka'da Ş/Ğ'nin bazı biçimleri olmadığı için yedek fonta düşülüyordu → başlıklar Fraunces, butonlar Nunito
- ✅ Seviye kartı çizimleri 640 px'e çıkarıldı (menüde büyük gösteriliyor)

## Aşama 11 — Genişleme: MCTS, Erime modu, tahta boyutu, AI vs AI ✅

Amaç: ilk sürümde kapsam dışı bırakılan iki ders konusunu (MCTS, slayt 28–31; şanslı oyunlar, slayt 32–33) oyuna eklemek.

- ✅ Motor: Erime modu (`engine/melt.ts`): simetrik çatlak karolar, her tur sonunda şans olayı (`meltPending`), `meltOutcomes` / `applyMelt`, batan penguen kaybeder (`sunk`, `loserOf`)
- ✅ `ai/expectiminimax.ts`: CHANCE düğümlü expectiminimax, MAX/MIN arasında alpha-beta, iterative deepening; trace'te `CHANCE` düğümleri
- ✅ `ai/mcts.ts`: UCT (UCB1, C = √2), expansion, playout (rastgele / "greedy" heavy playout), back-propagation; Erime modunda open-loop
- ✅ Yeni seviye 🦭 **Fok** (MCTS, 1,5 sn); Erime modunda diğer seviyeler expectiminimax'a geçiyor
- ✅ Menü: Mod (Klasik / Erime), Tahta (6×6–9×9), "AI vs AI" arenası (iki seviye seç, izle, skor)
- ✅ Tahta: çatlak karo görseli, erime animasyonu, üst barda "💧 N çatlak" / "E4 eridi!"
- ✅ Zihin Paneli: şans düğümü sayacı, ağaçta daire şeklinde şans düğümleri ve "E4 erir · %14" dalları; MCTS için simülasyon sayısı, en çok denenen hamleler (N, U/N) ve tahtada MCTS ısı haritası
- ✅ Testler (`tests/melt.test.ts`): kurallar; budamalı expectiminimax = literal EXPECTIMINIMAX (15 pozisyon × 3 derinlik); şanssız pozisyonda = alpha-beta; MCTS tek hamlede kazanmayı buluyor
- ✅ `npm run arena`: AI vs AI başsız karşılaştırma → `docs/arena.csv`, sonuçlar raporda (4.4)
- ✅ README, rapor (3.7, 3.8, 4.4), ekran görüntüleri (`melt.webp`, `mcts.webp`, yeni `menu.webp`)
- Not: Erime modunda "Minimax ile karşılaştır", hayalet penguenler ve TT sayacı gizli (şans düğümlü ağaçta anlamlı değiller)

## Plandan sapmalar / kararlar

- **Branch:** Aşama 0–5 tek branch'te yapılıp `main`'e alındı; Aşama 6'dan itibaren her aşama kendi `phase-N-…` branch'inde + PR.
- **"Kim başlasın":** Bölüm 3.1'de "Rastgele" var ama Bölüm 11 "rastgele seçenek yok" diyor → sadece Ben / AI.
- **Yazı tipi:** Fredoka yerine Fraunces (başlıklar) + Nunito (butonlar ve metin); sebebi Türkçe harf desteği, `docs/PLAN.md` 4.7 güncellendi.
- **Menüde logo:** Yeni editoryel menüde başlık tipografik; `logo` görseli şimdilik menüde kullanılmıyor (istenirse geri eklenir).
- **Ses aç/kapa butonu:** Bölüm 4.9 "ses yok" dediği için menüye konmadı.
- **Transposition table bench'te:** Bu oyunda bir transposition için bir penguenin 3 hamle yapması gerekiyor (≥ 6 ply), bu yüzden bench varsayılan derinliği 6. Derinlik 4'te TT fark yaratmaz.
