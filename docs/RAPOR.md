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
anlatılan minimax ve alpha-beta doğrudan uygulanabilir.

Projenin ikinci aşamasında oyuna derste anlatılan iki yaklaşım daha eklendi:

- **Erime modu (şanslı oyun, slayt 32–33):** Başta tahtada simetrik dağılmış birkaç **çatlak karo**
  vardır (7×7'de 8 tane) ve iki oyuncu da görür. Her tur sonunda (hamle sayısı çift olunca) bir
  şans olayı olur: kalan çatlak karolardan biri **eşit ihtimalle** erir. Eriyen karonun üstünde
  duran penguen batar ve kaybeder. Oyun artık deterministik değildir; AI **expectiminimax** oynar.
- **Fok seviyesi (slayt 28–31):** Değerlendirme fonksiyonu kullanmayan, **Monte Carlo tree
  search (UCT)** ile oynayan bir rakip. Hem klasik hem Erime modunda oynar.
- Ayrıca tahta boyutu seçilebilir (6×6–9×9) ve iki AI birbirine karşı oynatılabilir (**AI vs AI
  arenası**).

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
| Monte Carlo tree search, UCT / UCB1, playout policy              | 28–31     | `src/ai/mcts.ts`                                               | Fok seviyesi, "en çok denenen hamleler", MCTS ısı haritası   |
| Stochastic games, chance nodes, EXPECTIMINIMAX                   | 32–33     | `src/engine/melt.ts`, `src/ai/expectiminimax.ts`               | Erime modu, ağaçta daire şeklindeki şans düğümleri           |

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

Derinlik 1, 2, 3… diye artan aramalar; zaman her 64 düğümde kontrol edilir. Süre dolunca yarım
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

### 3.7 Monte Carlo tree search (slayt 28–31)

`mcts(state, options)` her iterasyonda slayt 29'daki dört adımı yapar:

1. **Selection:** kökten aşağı, her düğümde UCB1 değeri en yüksek çocuk seçilir (slayt 30):
   `UCB1(n) = U(n)/N(n) + C·√(ln N(parent) / N(n))`, `C = √2`.
2. **Expansion:** denenmemiş bir hamle yeni çocuk olarak eklenir.
3. **Simulation:** oyun sonuna kadar oynanır. Playout politikası: rastgele 3 hamle çekilir, rakibe en az
   hamle bırakanı oynanır (ucuz bir "heavy playout"; tamamen rastgele playout da `playout: 'random'`
   ile seçilebilir).
4. **Back-propagation:** yol üzerindeki her düğümde `N` bir artar; hamleyi yapan oyuncu kazandıysa `U`
   da artar.

Süre (1,5 sn) bitince **en çok denenen** kök hamlesi oynanır (slayt 31). Değerlendirme fonksiyonu
ve derinlik sınırı yoktur; AI'ın tek bilgisi oyunun kurallarıdır. Tarayıcıda 1,5 saniyede yaklaşık
20.000–40.000 simülasyon yapılır. Zihin Paneli kökün çocuklarını `N` (çubuk) ve `U/N` (kazanma oranı)
ile gösterir; "MCTS ısı haritası" her hedef karoya giden simülasyonların payını tahtaya çizer.

Erime modunda ağaç **open-loop**'tur: şans olayı ağaçta düğüm olarak tutulmaz, her iterasyon aşağı
inerken zarı yeniden atar. Bu yüzden bir düğümün istatistikleri yoluna çıkabilecek bütün erimelerin
ortalamasıdır; bir erime bir hamleyi imkânsız kılabildiği için her ziyarette yasallık kontrol edilir.

### 3.8 Şanslı oyun: Erime modu ve expectiminimax (slayt 32–33)

Motor (`src/engine/melt.ts`) slayt 4'teki tanımı şans düğümleriyle genişletir:

| Kavram             | Kodda                   | Açıklama                                                                         |
| ------------------ | ----------------------- | -------------------------------------------------------------------------------- |
| S0                 | `initialMeltState`      | Klasik başlangıç + `crackCount(N)` çatlak karo (nokta simetrik, köşelerden uzak) |
| Şans düğümü        | `state.meltPending`     | Hamle sayısı çift olunca `RESULT` bu bayrağı açar                                |
| Sonuçlar ve P(r)   | `meltOutcomes(s)`       | Kalan her çatlak karo, olasılık `1/k`                                            |
| RESULT(s, r)       | `applyMelt(s, tile)`    | Karo kırılır; üstünde penguen varsa `sunk` olur                                  |
| IS-TERMINAL, UTIL. | `isTerminal`, `utility` | Batan penguen kaybeder; bekleyen şans olayı varken durum terminal değildir       |

`expectiminimax.ts` slayt 32'deki tanımın birebir karşılığıdır: MAX düğümünde en büyük, MIN
düğümünde en küçük, **CHANCE** düğümünde çocukların olasılıkla ağırlıklı ortalaması alınır. MAX ve
MIN düğümleri arasında alpha-beta budaması sürer; ama bir şans düğümünün değeri için her sonucun
**tam** değeri gerekir, bu yüzden her sonuç `(−∞, +∞)` penceresiyle aranır ve budama şans
düğümünden geçmez. Derinlik sınırı yalnızca MAX/MIN hamlelerini sayar. Erime modunda Yavru (derinlik
2), Penguen (4) ve İmparator (iterative deepening, 1,5 sn) aynı arama ile oynar; sabit derinlikli
seviyelere geniş şans ağaçlarında donmamaları için 2,5 sn üst sınır konmuştur. Transposition table
bu modda kullanılmaz.

Testte (`tests/melt.test.ts`) budamalı expectiminimax'ın değeri, budamasız literal bir
EXPECTIMINIMAX uygulamasıyla 15 rastgele pozisyonda ve 1–3 derinlikte birebir karşılaştırılır.

Zihin Panelindeki ağaçta şans düğümleri **daire** olarak çizilir (AIMA gösterimi); altındaki her
dal "E4 erir · %14" gibi eriyen karoyu ve ihtimalini gösterir. Örneğin çatlak bir karoya kayan bir
hamlenin değeri yaklaşık `−10.000 / 7 ≈ −1.429` çıkar: 7 erimeden birinde AI batar. Minimax bu riski
"en kötü durum" diye görüp hamleyi tamamen reddederdi; expectiminimax riski ihtimaliyle tartar.

### 3.9 Seviyeler

| Seviye       | Algoritma                        | Derinlik / süre | Eval | Ekstralar                                                 |
| ------------ | -------------------------------- | --------------- | ---- | --------------------------------------------------------- |
| 🐣 Yavru     | Minimax                          | 2               | E1   | Eşit iyi hamlelerden tohumlu rastgele seçim; Geri Al açık |
| 🐧 Penguen   | Alpha-beta                       | 4               | E1   | —                                                         |
| 🦭 Fok       | MCTS (UCT)                       | 1,5 sn          | —    | Değerlendirme fonksiyonu yok                              |
| 👑 İmparator | Alpha-beta + iterative deepening | 1,5 sn          | E4   | Move ordering + transposition table                       |

Erime modunda Fok dışındaki seviyeler expectiminimax'a geçer (bkz. 3.8).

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

### 4.4 AI vs AI: MCTS ile alpha-beta (`npm run arena`)

Her eşleşmede 10 oyun, Erime modundaki Fok – İmparator eşleşmesinde 40 oyun; iki taraf da oyunların
yarısına başlar, süre limitli seviyeler 1,5 sn düşünür. Erime modunda zarlar oyun başına sabit tohumla
atılır. Sonuçlar oyunun son sürümüyle alındı ve `docs/arena.csv` dosyasında. Arama süreyle sınırlı
olduğu için tekrarlar birebir aynı sonucu vermeyebilir.

| Eşleşme                   | Mod    | Tahta | Sonuç   | Ortalama hamle |
| ------------------------- | ------ | ----- | ------- | -------------- |
| 🦭 Fok – 🐧 Penguen       | Klasik | 7×7   | 9 – 1   | 34,8           |
| 🦭 Fok – 🐧 Penguen       | Erime  | 7×7   | 7 – 3   | 29,0           |
| 🦭 Fok – 👑 İmparator     | Klasik | 7×7   | 1 – 9   | 33,0           |
| 🦭 Fok – 👑 İmparator     | Erime  | 7×7   | 17 – 23 | 30,3           |
| 🦭 Fok – 👑 İmparator     | Klasik | 9×9   | 0 – 10  | 55,1           |
| 👑 İmparator – 🐧 Penguen | Erime  | 7×7   | 9 – 1   | 27,2           |

- **Fok, Penguen'i iki modda da yener.** 4 hamle derinliğe sabitlenmiş alpha-beta, kendi ufkunun
  ötesini hiç göremez; MCTS ise her simülasyonda oyunu sonuna kadar oynar.
- **İmparator, Fok'u yener.** İyi bir değerlendirme fonksiyonu (E4, bölge BFS'i) ile yapılan derin
  alpha-beta araması, bu tahta boyutunda rastgele simülasyonlardan daha güvenilir bir bilgi.
- **Büyük tahta sonucu değiştirmez.** 9×9'da oyun belirgin biçimde uzar (55 hamle), İmparator
  10 oyunun hepsini kazanır.
- **Şans farkı küçültür.** Erime modunda Fok İmparator'a karşı 40 oyunun 17'sini kazanır (%43; klasik
  modda 10'da 1). İmparator 23 – 17 önde, ama bu fark 40 oyunla kesin bir üstünlük sayılmaz; 10 oyunluk
  sonuçlar da eğilim olarak okunmalı. Zar iki tarafın da hesabını bozar; expectiminimax şans
  düğümleri yüzünden aynı sürede daha sığ arar, MCTS ise şansı simülasyonlarında doğal olarak örnekler.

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

`npm test`: 84 Vitest testi.

- **Motor:** başlangıçta 17 yasal hamle, engeller, `result`'ın eski durumu değiştirmemesi, terminal ve
  utility, hash tutarlılığı, 1.000 rastgele oyunun N² − 2 hamle içinde bitmesi.
- **AI:** 20 pozisyonda minimax = alpha-beta = +ordering = +ordering+TT; alpha-beta düğüm sayısı ≤
  minimax; tek hamlede kazanma / kaybetmekten kaçma; trace tutarlılığı; determinizm; zaman limiti;
  panel sayıları = benchmark sayıları.
- **Ağaç, hayaletler, Eğitim Modu:** yeşil yol = oynanan hamle; hayalet dizileri trace'te var ve yasal;
  slayt 11'de budama C'de; geri adım = yeniden hesaplama; her pozisyonda minimax ≥ alpha-beta.
- **Erime modu ve MCTS:** çatlakların simetrik yerleşimi, her tur sonunda şans olayı, batan penguenin
  kaybetmesi; budamalı expectiminimax = literal EXPECTIMINIMAX (15 pozisyon × 3 derinlik); şanssız
  pozisyonda expectiminimax = alpha-beta; kesin erimede çatlak karoya basmama; MCTS'in tek hamlede
  kazanmayı bulması ve iki modda da yasal hamle döndürmesi.

Arayüz Playwright ile 1280×720, 1366×768 ve 1920×1080'de Chromium'da denendi.

## 7. Kapsam dışı bırakılanlar

Quiescence search ve horizon effect (slayt 23–25): bu oyunda "taş alma" gibi değerlendirmeyi aniden
değiştiren hamle yok. Forward pruning ve ProbCut (26–27). İlk sürümde kapsam dışı bırakılan MCTS
(28–31) ve şanslı oyunlar (32–33) ikinci aşamada eklendi (bkz. 3.7, 3.8 ve 4.4).
