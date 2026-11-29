# Penguin Meltdown — Proje Raporu

SENG 465 · Adversarial Search and Games

**Oyna:** https://goksubulut.github.io/penguins/ · **Kod:** https://github.com/goksubulut/penguins

![Oyun ekranı](screenshots/game.webp)

## 1. Oyun

İki penguen N×N buz tahtası üzerinde (normal oyunda 7×7) sırayla hamle yapar. Sırası gelen penguen
8 yönden birinde, satrançtaki vezir gibi düz bir çizgide istediği kadar kayar. Kırık bir karo, diğer
penguen ya da tahta kenarı kaymayı durdurur. Hamleden sonra penguenin **başladığı karo kırılır**.
Sırası geldiğinde hiç yasal hamlesi olmayan penguen suya düşer ve kaybeder. Her hamlede bir karo
kırıldığı için oyun en fazla N² − 2 hamlede biter ve beraberlik yoktur.

Oyun iki kişilik, sıfır toplamlı, deterministik ve tam bilgili bir oyundur. Bu yüzden derste
anlatılan minimax ve alpha-beta doğrudan uygulanabilir. Şans ve gizli bilgi olmadığı için
expectiminimax ya da MCTS gerekmez.

## 2. Oyun tanımı (slayt 4)

Motor (`src/engine/`) slayt 4'teki formel tanımın birebir karşılığıdır ve React'tan bağımsız, saf
TypeScript'tir.

| Slayt 4        | Kodda                       | Açıklama                                                                                         |
| -------------- | --------------------------- | ------------------------------------------------------------------------------------------------ |
| S0             | `initialState(size, first)` | Mavi (0,0), kırmızı (N−1,N−1), kırık karo yok                                                    |
| TO-MOVE(s)     | `toMove(s)`                 | Sıradaki oyuncu                                                                                  |
| ACTIONS(s)     | `actions(s)`                | 8 yön × engele kadar her karo; sıra sabit (yön 0..7, mesafe 1..n)                                |
| RESULT(s, a)   | `result(s, a)`              | **Yeni** durum döner (değişmez veri); başlangıç karosu kırılır, Zobrist hash artımlı güncellenir |
| IS-TERMINAL(s) | `isTerminal(s)`             | Sıradaki oyuncunun hamlesi yoksa                                                                 |
| UTILITY(s, p)  | `utility(s, p)`             | Kazanana `+(WIN − ply)`, kaybedene `−(WIN − ply)`, WIN = 10.000                                  |

`WIN − ply` sayesinde AI kazanırken en kısa yolu, kaybederken en uzun direnişi seçer.

## 3. Uygulanan algoritmalar ve slayt–kod eşleşmesi

Bakış açısı: **MAX = AI (kırmızı), MIN = oyuncu (mavi)**. Tüm puanlar kırmızının gözünden verilir.

| Ders kavramı                                                     | Slayt     | Kodda                                                          | Oyunda nerede görünür                                        |
| ---------------------------------------------------------------- | --------- | -------------------------------------------------------------- | ------------------------------------------------------------ |
| Oyun tanımı (S0, TO-MOVE, ACTIONS, RESULT, IS-TERMINAL, UTILITY) | 4         | `src/engine/rules.ts`, `src/engine/moves.ts`                   | Tüm kurallar                                                 |
| Game tree                                                        | 5         | `src/ai/trace.ts`, `src/ai/tree.ts`                            | Zihin Paneli ağacı, Eğitim Modu                              |
| Minimax                                                          | 6–8       | `src/ai/minimax.ts`                                            | Yavru seviyesi, karşılaştırma butonu, Eğitim Modu            |
| Alpha-beta pruning (α "en az", β "en fazla")                     | 10–13     | `src/ai/alphabeta.ts`                                          | Penguen ve İmparator seviyeleri, budanan dallar, Eğitim Modu |
| Move ordering, O(b^(m/2))                                        | 14–15     | `src/ai/ordering.ts`                                           | İmparator, benchmark, Eğitim Modu "Kötü sıralama" pozisyonu  |
| Transposition table                                              | 16        | `src/ai/transposition.ts`, `src/engine/hash.ts`                | İmparator, "hafızamdan hatırladım" sayacı                    |
| Heuristic evaluation function                                    | 17–18     | `src/ai/evaluate.ts` (E1–E3)                                   | Puan göstergesi, yaprak değerleri                            |
| Weighted linear function                                         | 19–21     | `src/ai/evaluate.ts` (E4)                                      | İmparator seviyesi                                           |
| Cutting off search (IS-CUTOFF, depth limit)                      | 22        | `src/ai/context.ts` (`isCutoff`), `minimax.ts`, `alphabeta.ts` | Seviyelerin derinlik ayarı                                   |
| Iterative deepening + zaman limiti                               | 22        | `src/ai/iterative.ts`                                          | İmparator, "N hamle ileriyi gördüm" sayacı                   |
| Breadth-first search                                             | Searching | `src/ai/territory.ts`                                          | Bölge haritası, E4'teki bölge terimi                         |

Fonksiyonların başında hangi slayta karşılık geldiklerini söyleyen yorumlar vardır (örn.
`// Slides 10–13: ALPHA-BETA-SEARCH`).

### 3.1 Minimax (slayt 6–8)

Derinlik sınırlı minimax: `IS-CUTOFF(s, d)` = terminal ya da `d ≥ derinlik sınırı`. Cutoff'ta
`EVAL(s)`, terminalde `UTILITY(s)` döner.

### 3.2 Alpha-beta (slayt 10–13)

Slayt 13'teki tanım: α = MAX için "en az", β = MIN için "en fazla"; kökte α = −∞, β = +∞.
MAX düğümünde `v ≥ β`, MIN düğümünde `v ≤ α` olunca kalan çocuklar üretilmeden budanır.
Üç sayaç ayrı tutulur: ziyaret edilen düğüm, budama olayı ve **budanan (hiç üretilmeyen) çocuk**.

### 3.3 Move ordering (slayt 14–15)

Sıra: (1) transposition table'daki en iyi hamle, (2) kökte önceki iterative deepening turunun en iyi
hamlesi, (3) kalanlar için hamleden sonra **rakibin hareket alanını en çok azaltan** önce.
Eşitlikler sabit ACTIONS sırasıyla çözülür, böylece arama deterministiktir.

### 3.4 Transposition table (slayt 16)

Anahtar: 52 bitlik Zobrist hash (kırık karolar + iki konum + sıradaki oyuncu). Kayıt:
`{ depth, value, flag: EXACT | LOWER | UPPER, bestMove }`. Kayıt yalnızca kalan derinlik yeterliyse
kullanılır; ~200.000 kayıt sınırında sığ kayıtlar atılır.

Bu oyunda bir transposition için bir penguenin aynı karo kümesini farklı sırayla gezmesi gerekir
(ör. x→a→b→z ve x→b→a→z). Bu da en az 3 hamle, yani ≥ 6 ply demektir. Bu yüzden TT'nin etkisi sığ
aramalarda görünmez; asıl katkısı iterative deepening turları arasında en iyi hamleyi taşımaktır.

### 3.5 Iterative deepening ve zaman limiti (slayt 22)

Derinlik 1, 2, 3… diye artan aramalar; zaman her 1.024 düğümde kontrol edilir. Süre dolunca yarım
kalan tur atılır ve **son tamamlanan turun** hamlesi oynanır. Kazanç/kayıp kesinleşince derinleştirme
erken durur.

### 3.6 Evaluation function'lar (slayt 17–21)

| Ad                    | Formül                                      | Kullanım           |
| --------------------- | ------------------------------------------- | ------------------ |
| E1 Hareket farkı      | `my − opp`                                  | Yavru, Penguen     |
| E2 Temkinli           | `2·my − opp`                                | (kişilik varyantı) |
| E3 Saldırgan          | `my − 2·opp`                                | (kişilik varyantı) |
| E4 Ağırlıklı doğrusal | `w1·(my − opp) + w2·(bölge_my − bölge_opp)` | İmparator          |

`my`/`opp`: kırmızının ve mavinin yasal hedef karo sayısı. **Bölge**: iki penguenden de birer BFS
yapılır (bir adım = bir kayma hamlesi); bir karo, oraya daha az hamlede ulaşan penguenindir.

### 3.7 Seviyeler

| Seviye       | Algoritma                        | Derinlik / süre | Eval | Ekstralar                                                 |
| ------------ | -------------------------------- | --------------- | ---- | --------------------------------------------------------- |
| 🐣 Yavru     | Minimax                          | 2               | E1   | Eşit iyi hamlelerden tohumlu rastgele seçim; Geri Al açık |
| 🐧 Penguen   | Alpha-beta                       | 4               | E1   | —                                                         |
| 👑 İmparator | Alpha-beta + iterative deepening | 1,5 sn          | E4   | Move ordering + transposition table                       |

AI bir Web Worker'da çalışır; düşünürken arayüz donmaz.

## 4. Sonuçlar

### 4.1 Benchmark: minimax → alpha-beta → ordering → TT (`npm run bench`)

20 sabit test pozisyonu (7 açılış, 7 orta oyun, 6 oyun sonu), derinlik 6, eval E1. Ham veri:
[`bench.csv`](bench.csv).

![Toplam düğüm sayısı](charts/bench-total.svg)

| Varyant                    | Toplam düğüm | Minimax'a göre | Toplam süre | Açılışlarda etkin dallanma b* |
| -------------------------- | -----------: | -------------: | ----------: | ----------------------------: |
| Minimax                    |   38.946.497 |           %100 |     24,7 sn |                          12,8 |
| Alpha-beta                 |      815.686 |           %2,1 |     0,59 sn |                           6,9 |
| Alpha-beta + move ordering |      141.479 |          %0,36 |     0,29 sn |                           5,1 |
| Alpha-beta + ordering + TT |      140.748 |          %0,36 |     0,31 sn |                           5,0 |

- **Dört varyant da 20 pozisyonun hepsinde aynı puanı buluyor** (testlerde de kontrol ediliyor).
  Budama sonucu değiştirmez, sadece hesabı azaltır.
- Etkin dallanma çarpanı b* = N^(1/d) (d = 6). Minimax'ta 12,8, iyi sıralı alpha-beta'da 5,0.
  Mükemmel sıralamada beklenen değer √12,8 ≈ 3,6 olurdu (slayt 15: O(b^m) → O(b^(m/2))). Bizim
  sıralamamız bu sınıra epey yaklaşıyor: 5,0 ≈ 12,8^0,64.
- TT'nin ek katkısı derinlik 6'da küçük (232 isabet), çünkü bu oyunda transposition ancak 6 ply'da
  başlar (3.4). İmparator'da TT asıl olarak iterative deepening turları ve hamleler arası bilgiyi
  taşır.

![Pozisyon başına düğüm sayısı](charts/bench-positions.svg)

Oyun ilerledikçe kırık karolar arttığı için ağaç küçülür. Oyun sonunda iki yöntem neredeyse aynı
sayıda düğüme bakar (ağaç zaten küçüktür), açılışta fark üç-dört basamaktır.

### 4.2 Oyun içi karşılaştırma ve seviye testi

- Zihin Paneli'ndeki **"Minimax ile karşılaştır"** butonu mevcut pozisyonu aynı derinlikte minimax ile
  de çözer. Örnek: Penguen seviyesinde 6. hamlede "Aynı hamle, %91 daha az düşünerek" (minimax
  25.667, alpha-beta 2.220 düğüm).
- **İmparator vs Penguen** (`npm run selfplay`, 20 oyun, 10'unda İmparator başlıyor): İmparator
  **20/20** kazandı. Süre limiti 1,5 sn, en fazla aşım 28 ms (izin verilen 100 ms).

### 4.3 E4 ağırlık ayarı (`npm run tune`)

E4'teki bölge ağırlığı w2, kendine karşı oynatılarak (self-play) ayarlandı: her w2 değeri, aynı
aramayı (iterative deepening + ordering + TT, hamle başına 250 ms) **E1 ile** yapan bir rakibe karşı
16 oyun oynadı. Oyunlar birbirinin aynısı olmasın diye her oyun 2 tohumlu rastgele açılış hamlesiyle
başlıyor; her açılış iki kez, renkler değiştirilerek oynanıyor. Ham veri: [`tuning.csv`](tuning.csv).

![E4 ağırlık ayarı](charts/tuning.svg)

|   w2 | E1'e karşı | Oran |
| ---: | ---------: | ---: |
|    0 |       6/16 |  %38 |
| 0,25 |       9/16 |  %56 |
|  0,5 |      10/16 |  %63 |
|    1 |       9/16 |  %56 |
|    2 |      10/16 |  %63 |

**Yorum:** w2 = 0'da E4, E1'in aynısıdır; beklenen oran %50'dir. 6/16 çıkması 16 oyunluk bir
denemenin gürültüsünü gösterir (bu örneklemde ±%12 civarı). Bölge terimi eklenince oran %56–63'e
çıkıyor, yani bölge bilgisi küçük ama tutarlı bir katkı sağlıyor. 0,5 ile 2 arasındaki fark ise bu
örneklemle ayırt edilemez. Bu yüzden İmparator'da planın başlangıç değerleri **w1 = 1, w2 = 0,5**
korundu. Daha kesin bir sonuç için oyun sayısını artırmak gerekir (`npm run tune 100`).

## 5. AI'ın düşüncesini görünür yapan katmanlar

Arama algoritmaları görselleştirme yapmaz; sadece bir **trace** (olay kaydı: `enter`, `leaf`,
`update`, `prune`, `exit`) yazar. Ekranda görülen her şey bu kayıttan gelir. Sunumdaki ana cümle:
_"Ekranda gördüğünüz her şey AI'ın gerçekten hesapladığı şey."_

| Katman             | Ne gösterir                                                                                                                         | Trace modu                        |
| ------------------ | ----------------------------------------------------------------------------------------------------------------------------------- | --------------------------------- |
| Sayaçlar           | Düşünülen durum, budanan dal, derinlik, süre, TT isabeti, puan, "Kim önde?" çizgisi                                                 | `off`/`summary` (sadece sayaçlar) |
| Üst ağaç           | Kök + ilk iki seviye, α/β, budananlar, seçilen yol; hover ile tahtada önizleme                                                      | `summary` (derinlik ≤ 2)          |
| Hayalet Penguenler | Aramada gerçekten bakılan diziler (AI seçeneği → oyuncu cevabı → AI karşılığı), budanan dala girişte kırmızı yanıp sönme, son oklar | `summary`                         |
| Bölge haritası     | BFS bölgeleri (E4'ün ikinci terimi)                                                                                                 | —                                 |
| Eğitim Modu        | 4×4'te tam ağaç, olay olay, Türkçe açıklama                                                                                         | `full` (≤ 5.000 olay)             |

Testler bu dürüstlüğü kontrol eder: tam trace'teki `enter` sayısı = düğüm sayacı, her `enter`'ın bir
`exit`'i var, `prune` olaylarındaki atlanan hamle toplamı = budanan çocuk sayacı; ağaçtaki yeşil yol
oynanan hamleyle aynı; oynatılan her hayalet dizisi ağaçta gerçekten var.

### Eğitim Modu ve slayt 11

![Eğitim Modu: slayt 11](screenshots/training.webp)

"Slayt 11" hazır pozisyonu bir tarama scriptiyle, ders kitabındaki şekle (AIMA Şekil 5.5) uyacak
şekilde bulundu: kökün 3 seçeneği (B, C, D) ve her birinin 3 cevabı var. B tam aranır ve kök
α = −1 olur. C'nin ilk cevabı −∞ (AI hapsolur) gelir; C en fazla −∞ olabileceği için kalan iki
cevaba hiç bakılmaz ✂️. D azalan değerlerle tam aranır, kökün değeri B'den gelir. "Kötü sıralama"
pozisyonunda sıralamasız alpha-beta hiç budayamaz; "Move ordering" açılınca budama ortaya çıkar
(slayt 14).

## 6. Test

`npm test`: 54 Vitest testi.

- **Motor:** başlangıçta 17 yasal hamle, engeller, `result`'ın eski durumu değiştirmemesi, terminal ve
  utility, hash tutarlılığı, 1.000 rastgele oyunun N² − 2 hamle içinde bitmesi.
- **AI:** 20 pozisyonda minimax = alpha-beta = +ordering = +ordering+TT; alpha-beta düğüm sayısı ≤
  minimax; tek hamlede kazanma / kaybetmekten kaçma; trace tutarlılığı; determinizm; zaman limiti;
  panel sayıları = benchmark sayıları.
- **Ağaç, hayaletler, Eğitim Modu:** yeşil yol = oynanan hamle; hayalet dizileri trace'te var ve yasal;
  slayt 11'de budama C'de; geri adım = yeniden hesaplama; her pozisyonda minimax ≥ alpha-beta.

Arayüz Playwright ile 1280×720, 1366×768 ve 1920×1080'de Chromium'da denendi.

## 7. Kapsam dışı bırakılanlar

Quiescence search ve horizon effect (slayt 23–25): bu oyunda "taş alma" gibi değerlendirmeyi aniden
değiştiren hamle yok. Forward pruning ve ProbCut (26–27), MCTS (28–31), chance node'lu stokastik
oyunlar (32–33; oyunda şans yok). Gelecek çalışma: İmparator'a alternatif bir MCTS seviyesi eklenip
alpha-beta ile karşılaştırılabilir.
