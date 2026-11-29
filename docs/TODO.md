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
- ⬜ GitHub Pages'in repo ayarlarından açılması (Settings → Pages → Source: GitHub Actions) — **senin yapman gerekiyor**
- ⬜ Kabul: boş uygulama Pages linkinde açılıyor (main'e merge sonrası)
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
- ⬜ E4 ağırlıklarını (w1, w2) self-play ile ayarla, rapora yaz

## Aşama 5 — Katman 1: Sayaçlar 🟡 (neredeyse bitti)

- ✅ Zihin Paneli iskeleti, sayaçlar, puan göstergesi + yorum, "Kim önde?" çizgisi
- ✅ Sayıların sıfırdan yukarı sayarak gelmesi
- ✅ "Minimax ile karşılaştır" butonu (ayrı worker'da; iki çubuk + "Aynı hamle, %91 daha az düşünerek")
- ✅ Kabul: panel kapalıyken AI hızı değişmiyor (arama hep worker'da ve aynı trace modunda; panel sadece çizimi etkiler)
- ⬜ Kabul: panel sayıları bench ile aynı (bench pozisyonu oyunda kurulup elle karşılaştırılacak)

## Aşama 6 — Katman 2: Üst ağaç ⬜

- ⬜ `TreeView`: kök + 2 seviye (summary trace'ten), "+N hamle daha" kutusu, tıklayınca açılma
- ⬜ △/▽ düğümler, α/β rozeti, budananlar gri + makas, seçilen yol yeşil
- ⬜ Hover → hayalet önizleme, beliriş animasyonu (~1 sn)

## Aşama 7 — Katman 3: Hayalet Penguenler + Bölge haritası 🟡

- ✅ Bölge haritası (BFS, `ai/territory.ts`) + üst bar anahtarı
- ⬜ GhostLayer: trace'ten örneklenen ≤ 40 dizi, dizi başına ≤ 3 hamle, silik çatlak
- ⬜ Budanan dala giren hayaletin kırmızı yanıp sönmesi, son oklar (düz kırmızı / kesikli mavi)
- ⬜ Hız ayarı (Yavaş / Normal / Hızlı); kapalıyken AI beklemeden oynar

## Aşama 8 — Eğitim Modu ⬜

- ⬜ 4×4 hazır pozisyonlar (Başlangıç, Slayt 11, Kötü sıralama, Oyun sonu)
- ⬜ Tam ağaç yerleşimi, adım / geri / oynat / başa sar, move ordering anahtarı
- ⬜ Türkçe açıklama cümleleri (`training/explain.ts`), sayaç şeridi, minimax vs alpha-beta
- ⬜ (İyi olur) "Sen tahmin et" alt modu

## Aşama 9 — Tasarımların entegrasyonu 🎨

- ✅ Placeholder'lar + otomatik dosya algılama hazır
- ✅ Espri metinleri: Waddle I Do Now?, Slip Happens, Cold Feet, No Floe Zone
- ✅ Nasıl Oynanır modalı
- 🎨 Bölüm 4'teki "Zorunlu" varlıklar (`npm run assets` eksikleri listeler)
- ⬜ Su sıçraması efekti (fx_splash), buz parçacıkları, kar, paralaks

## Aşama 10 — Cila ve teslim ⬜

- ⬜ Chrome / Firefox / Safari, 1366×768 ve 1920×1080
- ⬜ README: oyun linki, ekran görüntüleri, GIF
- ⬜ Rapor için bench grafikleri, slayt–kod tablosu

## Plandan sapmalar / kararlar

- **Branch:** Bu oturumda tüm iş `claude/lucid-allen-hailcq` branch'inde; aşama başına ayrı branch/PR yerine. İstersen PR açarım.
- **"Kim başlasın":** Bölüm 3.1'de "Rastgele" var ama Bölüm 11 "rastgele seçenek yok" diyor → sadece Ben / AI.
- **Ses aç/kapa butonu:** Bölüm 4.9 "ses yok" dediği için menüye konmadı.
- **Transposition table bench'te:** Bu oyunda bir transposition için bir penguenin 3 hamle yapması gerekiyor (≥ 6 ply), bu yüzden bench varsayılan derinliği 6. Derinlik 4'te TT fark yaratmaz.
