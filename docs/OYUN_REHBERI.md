# Penguin Meltdown: Oyun ve Kod Rehberi

SENG 465 (Adversarial Search) projesi için hazırlanmış bir rehber. Amacı, oyunu baştan sona
anlamak ve sunumda rahatça anlatabilmek. Buradaki her sayı repodaki bir dosyadan alındı
(`docs/RAPOR.md`, `docs/arena.csv`, `docs/bench.csv`, `docs/tuning.csv`, test çıktısı). Kod
referansları `dosya:satır` biçimindedir ve bu rehberin yazıldığı andaki koda göredir.

- **Canlı oyun:** https://goksubulut.github.io/penguins/
- **Kısa rapor:** [`RAPOR.md`](RAPOR.md) · **Plan:** [`PLAN.md`](PLAN.md)

## İçindekiler

1. [Oyun nedir?](#1-oyun-nedir)
2. [Modlar, ayarlar ve seviyeler](#2-modlar-ayarlar-ve-seviyeler)
3. [Algoritmalar](#3-algoritmalar)
4. [Müfredatla eşleme](#4-müfredatla-eşleme)
5. [Teknolojiler, proje yapısı ve mimari](#5-teknolojiler-proje-yapısı-ve-mimari)
6. [Testler ve araçlar](#6-testler-ve-araçlar)
7. [Sunum için: olası sorular ve demo akışı](#7-sunum-için-olası-sorular-ve-demo-akışı)

---

## 1. Oyun nedir?

**Penguin Meltdown**, iki penguenin eriyen bir buz tabakası üzerinde birbirini hapsetmeye
çalıştığı, sıra tabanlı bir tarayıcı oyunudur. Oyun iki kişilik, **sıfır toplamlı**,
**deterministik** (Klasik modda) ve **tam bilgili** bir oyundur. Bu dört özellik, derste
anlatılan minimax ve alpha-beta algoritmalarının doğrudan uygulanabilmesi için gereken
koşullardır. Tür olarak "Isolation" ya da "Amazons" ailesine benzer.

### 1.1 Kurallar

| Kural             | Açıklama                                                                                                 | Kodda                            |
| ----------------- | -------------------------------------------------------------------------------------------------------- | -------------------------------- |
| Tahta             | N×N buz karosu (varsayılan 7×7; menüden 6, 7, 8, 9). Mavi sol üstte (A1), kırmızı sağ altta başlar.      | `src/engine/rules.ts:12`         |
| Hamle             | Sırası gelen penguen 8 yönden birinde (satrançtaki vezir gibi) düz bir çizgide **istediği kadar kayar**. | `src/engine/moves.ts:6`, `:18`   |
| Engeller          | Kayma; kırık karo, diğer penguen ya da tahta kenarı gelince durur. Bunların üzerinden atlanamaz.         | `src/engine/moves.ts:27–37`      |
| Arkada eriyen buz | Hamleden sonra penguenin **kalktığı karo kırılır** ve bir daha kullanılamaz.                             | `src/engine/rules.ts:71–72`      |
| Kim kaybeder?     | Sırası geldiğinde **hiç yasal hamlesi olmayan** penguen suya düşer ve kaybeder.                          | `src/engine/rules.ts:97`, `:108` |
| Beraberlik        | Yoktur. Her hamlede bir karo kırıldığı için oyun en fazla N² − 2 hamlede biter.                          | test: `tests/engine.test.ts`     |

**Küçük örnek:** 7×7 boş tahtada mavi (A1) sağa 6, aşağı 6, çapraza 5 karo kayabilir (çaprazda 7. karo kırmızının yeridir). Yani başlangıçta her penguenin **17 yasal hamlesi** vardır. Bu sayı
bir testle de doğrulanır ("7x7 start gives each penguin 17 moves").

### 1.2 Ekranlar

| Ekran                   | Ne yapılır                                                                                                                                                                                                     |
| ----------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| **Menü**                | Rakip seviyesi (Yavru, Penguen, Fok, İmparator), mod (Klasik / Erime 🎲), tahta boyutu (6–9), ilk hamle (Ben / AI). Buradan "Oyna", "AI vs AI", "Eğitim Modu", "Nasıl Oynanır" ve "İki kişilik (test)" açılır. |
| **Oyun**                | Tahta, sıra rozeti, hamle sayacı. Üst çubukta Geri Al (yalnız Yavru), Yeniden Başla, Menü, Zihin Paneli, Hayalet Penguenler (ve hızı), Bölge haritası, Fok'ta MCTS ısı haritası düğmeleri.                     |
| **AI Zihin Paneli**     | AI'ın son aramasının sayaçları: düşünülen durum, budanan dal, derinlik, süre, TT isabeti, puan ve "Kim önde?" çizgisi; arama ağacı (kök + 2 seviye); "Minimax ile karşılaştır" butonu.                         |
| **Eğitim Modu**         | 4×4 tahtada hazır pozisyonlar (Başlangıç, Slayt 11, Kötü sıralama, Oyun sonu). Minimax ya da alpha-beta, derinlik 2/3, move ordering aç/kapa. Arama **olay olay** oynatılır, her olay Türkçe açıklanır.        |
| **AI vs AI arenası**    | Mavi ve kırmızıya ayrı seviye seçilir, iki AI birbirine karşı oynar. Skor "Sonraki oyun" ile birikir, menüden açılan yeni arena 0:0 başlar. Mod ve boyut menüden gelir.                                        |
| **Oyun sonu penceresi** | Kazanan, toplam hamle, AI'ın düşündüğü durum sayısı, budanan dal, en derin seviye; "Tekrar Oyna" / "Seviye Değiştir".                                                                                          |

### 1.3 Adım adım nasıl oynanır?

1. Menüde **rakibini** seç (örn. 🐧 Penguen). Kartın altında hangi algoritmayı kullandığı yazar.
2. **Modu** (Klasik veya Erime 🎲) ve **tahta boyutunu** seç.
3. **Kim başlasın?** kısmında "Ben" ya da "AI" seç. Sen her zaman **mavisin**, AI **kırmızı**.
4. **Oyna**'ya bas.
5. Sıra sendeyken fareyi bir karonun üzerine getir: yasal bir hedefse kayma yolu tahtada
   noktalarla gösterilir. **Hedef karoya tıkla**, penguen oraya kayar ve arkasındaki karo kırılır.
6. AI düşünürken (en az 400 ms, `src/state/gameStore.ts:49`) Zihin Paneli canlı güncellenir.
   Hayalet Penguenler açıksa AI, hamlesini oynamadan önce aramada gerçekten baktığı dizileri yarı
   saydam penguenlerle tekrar oynatır.
7. Hamlesi kalmayan penguen suya düşer; oyun sonu penceresi açılır.

Erime modunda ayrıca her iki hamlede bir "Buz eriyor… 🎲" mesajıyla bir çatlak karo rastgele erir.

---

## 2. Modlar, ayarlar ve seviyeler

### 2.1 Klasik mod

Şans yoktur; sonuç yalnızca iki penguenin hamlelerine bağlıdır. Bu, dersin "deterministic, turn
taking, two-player, zero-sum game with perfect information" tanımıdır. Bütün seviyeler kendi
"normal" algoritmalarıyla oynar.

### 2.2 Erime modu 🎲 (şanslı oyun)

| Özellik            | Değer                                                                                                                   | Kodda                      |
| ------------------ | ----------------------------------------------------------------------------------------------------------------------- | -------------------------- |
| Çatlak karo sayısı | `2·⌈N/2⌉`: 6×6 → 6, 7×7 → 8, 8×8 → 8, 9×9 → 10                                                                          | `src/engine/melt.ts:15`    |
| Yerleşim           | **Nokta simetrik** çiftler halinde (karo i ve N²−1−i). Başlangıç köşeleri, komşuları ve (tek N'de) merkez hiç çatlamaz. | `src/engine/melt.ts:18–46` |
| Şans olayı zamanı  | Her tam turdan sonra (hamle sayısı çift olunca) `meltPending` bayrağı açılır.                                           | `src/engine/melt.ts:49–57` |
| Olasılık           | Kalan k çatlak karodan her biri **1/k** ihtimalle erir.                                                                 | `src/engine/melt.ts:66–70` |
| Batma              | Eriyen karonun üstünde duran penguen **batar ve kaybeder** (`sunk`).                                                    | `src/engine/melt.ts:73–96` |
| Çatlaktan kalkmak  | Penguenin kalktığı çatlak karo zaten kırılır, artık "eriyebilir" listesinde değildir.                                   | `src/engine/melt.ts:50–54` |

Simetri, iki oyuncudan birine başlangıçta avantaj vermemek için seçildi. Çatlaklar iki oyuncuya
da görünür (💧), yani oyun hâlâ **tam bilgili**dir; değişen tek şey **deterministik olmaması**dır.

### 2.3 Tahta boyutları (6–9)

Tahta büyüdükçe dallanma çarpanı ve oyun uzunluğu artar. Arena verisine göre Fok–İmparator
eşleşmesi 7×7'de ortalama 33,0 hamle, 9×9'da 55,1 hamle sürüyor (`docs/arena.csv`). Sabit
derinlikli seviyeler büyük tahtada aynı derinliğe bakar ama daha uzun sürer; zaman limitli
seviyeler (İmparator, Fok) aynı sürede daha sığ bakar.

### 2.4 Rakip seçenekleri

| Seçenek                 | Ne olur                                                                                                                                                                           |
| ----------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| **AI'a karşı** ("Oyna") | Sen maviyle, seçilen seviye kırmızıyla oynar.                                                                                                                                     |
| **İki kişilik (test)**  | Aynı bilgisayarda iki insan sırayla oynar ("hotseat"). AI ve Zihin Paneli çalışmaz; kuralları denemek içindir.                                                                    |
| **AI vs AI arenası**    | Mavi ve kırmızı için ayrı seviye. Arama her zaman kırmızı (MAX) için yazıldığından mavi AI, **renkleri aynalanmış** tahtada düşünür (bkz. 3.12). Panel yalnız kırmızıyı gösterir. |

### 2.5 Zorluk seviyeleri

Tanımlar `src/ai/levels.ts:22–68` içinde, seçim mantığı `src/ai/search.ts:47–135` içindedir.

| Seviye       | Klasik modda algoritma                                                 | Derinlik / süre | Eval | Ordering | TT  | Erime modunda                                         | Ekstra                                                              |
| ------------ | ---------------------------------------------------------------------- | --------------- | ---- | -------- | --- | ----------------------------------------------------- | ------------------------------------------------------------------- |
| 🐣 Yavru     | Minimax                                                                | derinlik 2      | E1   | yok      | yok | Expectiminimax, derinlik 2 (≤ 2,5 sn)                 | Eşit iyi hamleler arasında tohumlu rastgele seçim; **Geri Al** açık |
| 🐧 Penguen   | Alpha-beta                                                             | derinlik 4      | E1   | yok      | yok | Expectiminimax + alpha-beta, derinlik 4 (≤ 2,5 sn)    | —                                                                   |
| 🦭 Fok       | Monte Carlo tree search (UCT)                                          | 1,5 sn          | yok  | —        | —   | Aynı MCTS, erimeyi her simülasyonda zarla örnekler    | Değerlendirme fonksiyonu yok                                        |
| 👑 İmparator | Alpha-beta + iterative deepening + move ordering + transposition table | 1,5 sn          | E4   | var      | var | Expectiminimax + iterative deepening, 1,5 sn (TT yok) | —                                                                   |

Notlar:

- Menüdeki güç sırası `yavru → penguen → fok → imparator` (`src/ai/levels.ts:71`); bu sıra
  arena sonuçlarına dayanır.
- Erime modunda sabit derinlikli seviyelere 2,5 sn üst sınır konmuştur (`MELT_TIME_CAP_MS`,
  `src/ai/levels.ts:74`). Şans ağacı çok genişleyince donmasınlar diye.
- Fok'un konfigürasyonunda `eval: 'E1'` yazsa da MCTS bu alanı hiç kullanmaz.

### 2.6 Oyuncuya stratejik ipuçları

- **Hareket alanı her şeydir.** AI'ın en temel ölçüsü (E1) "benim hamle sayım − rakibin hamle
  sayısı"dır. Sen de her hamlede rakibe kalan çizgileri kesmeye, kendine açık çizgiler bırakmaya
  çalış.
- **Merkez kenardan iyidir.** Ortadaki bir karodan 8 yöne de kayılabilir; köşede yalnız 3 yön
  vardır.
- **Bölge düşün.** Tahta ikiye bölünmeye başladığında, sana daha yakın (daha az hamlede
  ulaşabileceğin) karo sayısı önemlidir. Menüdeki **Bölge haritası** bunu gösterir; İmparator'un
  E4 fonksiyonu tam olarak bunu da hesaplar.
- **Uzun kaymak her zaman iyi değil.** Arkanda kırdığın tek karo, kendi dönüş yolunu kesebilir.
- **Erime modunda:** Şans olayı çift numaralı hamleden **sonra** gelir. Erime anında çatlak bir
  karoda duruyorsan kaybetme ihtimalin 1/k'dir (k = kalan çatlak sayısı). Çatlak azaldıkça bu
  risk büyür; son çatlakta durmak kesin yenilgidir.
- **Yavru'ya karşı Geri Al** kullanıp farklı hamleleri deneyebilirsin; öğrenmek için iyidir.

---

## 3. Algoritmalar

Ortak bakış açısı: **MAX = AI (kırmızı), MIN = oyuncu (mavi)**. Bütün puanlar kırmızının
gözünden verilir (`src/ai/context.ts:69`, `kindOf`).

### 3.1 Oyun tanımı (formal model)

Motor (`src/engine/`), dersteki formel tanımın birebir karşılığıdır ve React'tan bağımsız, saf
TypeScript'tir.

| Ders           | Kodda                        | Ne yapar                                                                                   |
| -------------- | ---------------------------- | ------------------------------------------------------------------------------------------ |
| S0             | `initialState` `rules.ts:12` | Mavi (0,0), kırmızı (N−1,N−1), kırık karo yok                                              |
| TO-MOVE(s)     | `toMove` `rules.ts:60`       | Sıradaki oyuncu                                                                            |
| ACTIONS(s)     | `actions` `moves.ts:65`      | 8 yön × engele kadar her karo; sabit sıra (yön 0..7, mesafe 1..n)                          |
| RESULT(s, a)   | `result` `rules.ts:66`       | **Yeni** bir durum döner (eski durum değişmez); başlangıç karosu kırılır, hash güncellenir |
| IS-TERMINAL(s) | `isTerminal` `rules.ts:97`   | Sıradaki oyuncunun hamlesi yoksa (ya da Erime'de biri battıysa)                            |
| UTILITY(s, p)  | `utility` `rules.ts:108`     | Kazanana `+(WIN − ply)`, kaybedene `−(WIN − ply)`, `WIN = 10.000`                          |

**Neden böyle?**

- **Değişmez (immutable) durum:** `result` yeni bir nesne döndürür. Arama geri dönerken "hamleyi
  geri alma" kodu gerekmez; hata ihtimali azalır. Geçmiş (undo, Eğitim Modu'nda geri adım) de
  bedavaya gelir.
- **`WIN − ply`:** AI kazanırken en kısa yolu, kaybederken en uzun direnişi seçer. Sadece `±WIN`
  olsaydı "3 hamlede kazanmak" ile "15 hamlede kazanmak" aynı görünürdü.
- **Sabit ACTIONS sırası:** Arama deterministik olur; testler ve benchmark tekrarlanabilir.

### 3.2 Minimax (derinlik sınırlı)

**Ne yapar:** Oyun ağacını belirli bir derinliğe kadar tamamen açar. MAX düğümünde çocukların en
büyüğünü, MIN düğümünde en küçüğünü alır. Derinlik sınırına gelince `EVAL(s)`, terminalde
`UTILITY(s)` döner.

**Nerede:** `src/ai/minimax.ts:16` (`minimax`), `:32–71` (`minimaxValue`). Cutoff testi
`src/ai/context.ts:42` (`isCutoff`). Oyunda: **Yavru** seviyesi, Zihin Paneli'ndeki "Minimax ile
karşılaştır" butonu, Eğitim Modu.

```text
MINIMAX(s, d):
  if IS-TERMINAL(s): return UTILITY(s, MAX)
  if d ≥ limit:      return EVAL(s)
  if TO-MOVE(s) = MAX: return max over a in ACTIONS(s) of MINIMAX(RESULT(s,a), d+1)
  else:               return min over a in ACTIONS(s) of MINIMAX(RESULT(s,a), d+1)
```

**Neden:** Dersin temel algoritması; alpha-beta'nın doğruluğunu ölçmek için referans. Yavru'da
bilinçli olarak zayıf tutuldu (derinlik 2, eşit hamleler arasında rastgele seçim,
`src/ai/search.ts:119–123`), böylece yeni başlayan biri de kazanabilir.

**Ders konusu:** Game Playing, slayt 6–8.

### 3.3 Alpha-beta budama

**Ne yapar:** Minimax ile **aynı değeri** bulur ama sonucu değiştiremeyecek dalları hiç açmaz.

- α: MAX'ın şimdiye kadar garantilediği en iyi değer ("en az").
- β: MIN'in şimdiye kadar garantilediği en iyi değer ("en fazla").
- Kökte α = −∞, β = +∞ (`src/ai/alphabeta.ts:44–45`).
- MAX düğümünde `v ≥ β` olunca budanır (`alphabeta.ts:122`), MIN düğümünde `v ≤ α` olunca
  budanır (`alphabeta.ts:130`).

```text
AB(s, d, α, β):
  if terminal or cutoff: return UTILITY / EVAL
  if MAX: v = −∞
     for a in ACTIONS(s):
        v = max(v, AB(RESULT(s,a), d+1, α, β))
        if v ≥ β: budama (kalan çocuklar üretilmez); return v
        α = max(α, v)
  if MIN: simetrik (v ≤ α → budama, β = min(β, v))
```

**Nerede:** `src/ai/alphabeta.ts:32` (`alphaBeta`), `:51` (`abValue`), budama kaydı `:148`
(`prune`). Üç sayaç ayrı tutulur: ziyaret edilen düğüm, budama olayı ve **budanan (hiç
üretilmeyen) çocuk** (`src/ai/stats.ts`). Oyunda: **Penguen** (derinlik 4) ve **İmparator**.

**Küçük örnek (Eğitim Modu, "Slayt 11"):** 4×4 tahtada kökün 3 seçeneği var (B, C, D), her birinin
3 cevabı. B tam aranır ve kökte α = −1 olur. C'nin ilk cevabı −∞ (AI hapsolur) gelir; C en fazla
−∞ olabileceği için, yani B'den kesin kötü olduğu için, kalan iki cevaba hiç bakılmaz ✂️. Bu
pozisyon ders kitabındaki şekle (AIMA Şekil 5.5) uyacak şekilde bir tarama scriptiyle bulundu
(`src/training/positions.ts`).

**Neden:** Projenin ana algoritması. Aynı sürede çok daha derine bakmayı sağlar ve sonucu
değiştirmez (bunu 20 pozisyonda test ediyoruz). Ölçülen kazanç için bkz. 3.13.

**Ders konusu:** Game Playing, slayt 10–13.

### 3.4 Hamle sıralama (move ordering)

**Ne yapar:** Alpha-beta'nın budama miktarı, iyi hamlelere ne kadar erken bakıldığına bağlıdır.
Mükemmel sıralamada karmaşıklık O(b^m)'den O(b^(m/2))'ye iner. Sıralama:

1. Transposition table'daki en iyi hamle,
2. (kökte) önceki iterative deepening turunun en iyi hamlesi,
3. kalanlar: hamleden sonra **rakibin hareket alanını en çok azaltan** önce.

Eşitlikler sabit ACTIONS sırasıyla çözülür, arama deterministik kalır.

**Nerede:** `src/ai/ordering.ts:12–27` (anahtar hesabı `:23`), çağrı `src/ai/alphabeta.ts:99–104`.
Sıralama kapalıyken bile TT/önceki tur hamlesi öne alınır (`hintFirst`, `alphabeta.ts:165`
civarı). Oyunda: **İmparator**; Eğitim Modu'nda "Kötü sıralama" pozisyonu: sıralamasız
alpha-beta hiç budayamaz, "Move ordering" açılınca budama ortaya çıkar.

**Neden bu sezgi?** "Rakibe en az hamle bırak" hem ucuzdur (tek bir `countMoves`) hem de E1
değerlendirmesiyle aynı yöndedir; yani iyi olması muhtemel hamleler gerçekten öne gelir. Killer
move ya da history heuristic gibi alternatifler daha karmaşıktır; benchmark bu basit sıralamanın
yeterli olduğunu gösteriyor (3.13).

**Ders konusu:** slayt 14–15.

### 3.5 Transposition table + Zobrist hashing

**Ne yapar:** Farklı hamle sıralarıyla aynı pozisyona gelinirse (transposition), o pozisyonun daha
önce hesaplanan değeri yeniden kullanılır.

- **Zobrist hashing** (`src/engine/hash.ts`): Her (karo, durum) çifti için sabit rastgele bir sayı
  üretilir (`zobrist`, `hash.ts:27`; tohumlu `mulberry32` PRNG, `hash.ts:16`). Pozisyonun hash'i
  bunların XOR'udur (`computeHash`, `hash.ts:40`). Hamle yapınca bütün tahtayı baştan hesaplamak
  yerine sadece değişen parçalar XOR'lanır (artımlı güncelleme, `src/engine/rules.ts:75–76`).
  İki bağımsız 32 bitlik yarı birleştirilip 52 bitlik bir anahtar yapılır (`combine`, `hash.ts:38`);
  JavaScript `number`'ında güvenle `Map` anahtarı olur.
- **Tablo kaydı** (`src/ai/transposition.ts:14`): `{ depth, value, flag: EXACT | LOWER | UPPER,
bestMove }`. Kayıt yalnızca kalan derinlik yeterliyse kullanılır (`alphabeta.ts:81–97`). Alpha-beta
  penceresi yüzünden değer kesin olmayabilir; bayrak bunu tutar: `v ≤ α0 → UPPER`, `v ≥ β0 → LOWER`,
  aksi halde `EXACT` (`alphabeta.ts:141`).
- **Sınır:** ~200.000 kayıt; dolunca sığ kayıtlar atılır (`transposition.ts:37`), daha derin
  sonuç daha sığ olanın üzerine yazılmaz (`:31`).

**Neden Zobrist?** Pozisyonu string'e çevirip anahtar yapmak her düğümde O(N²) iş ve bellek
demektir. Zobrist hash, hamle başına birkaç XOR ile güncellenir ve çarpışma ihtimali 52 bitte
ihmal edilebilir. Test: "same state via different move orders → same hash; incremental = full".

**Bu oyuna özgü dürüst not:** Bir transposition için bir penguenin aynı karo kümesini farklı
sırayla gezmesi gerekir (x→a→b→z ve x→b→a→z). Bu en az 3 hamle, yani ≥ 6 ply demektir. Bu yüzden
derinlik 6 benchmark'ında TT'nin ek katkısı küçük (açılış-1'de 85 isabet; bütün 20 pozisyonda
toplam 232). TT'nin İmparator'daki asıl işi, **iterative deepening turları arasında en iyi hamleyi
taşımak**tır (ordering'in 1. maddesi). TT, iterative deepening'de oyun boyunca paylaşılır ve yeni
oyunda temizlenir (`src/ai/search.ts:41–45`).

**Ders konusu:** slayt 16.

### 3.6 Iterative deepening + zaman sınırı

**Ne yapar:** Derinlik 1, 2, 3, … diye artan alpha-beta aramaları yapar. Süre dolunca yarım
kalan tur atılır ve **son tamamlanan turun** hamlesi oynanır.

```text
ID(s, süre):
  best = null
  for d = 1, 2, 3, ...:
     try:   res = ALPHA-BETA(s, d, rootFirst = best)   # d = 1 her zaman tamamlanır
            best = res.move
            if |res.value| > WIN/2: break               # kazanç/kayıp kesinleşti
     catch Timeout: break
  return best
```

**Nerede:** `src/ai/iterative.ts:27–59`. Zaman kontrolü her 64 düğümde bir yapılır
(`src/ai/context.ts:35–39`); aşılırsa `Timeout` istisnası fırlatılır (`src/ai/stats.ts:31`).
Derinlik 1'e süre sınırı verilmez, böylece oynayacak bir hamle her zaman vardır. En fazla derinlik
"kalan boş karo + 1" ile sınırlanır (oyun daha uzun süremez).

**Neden?**

- Sabit derinlik, açılışta çok yavaş, oyun sonunda gereksiz sığ olur. Süre sınırı her pozisyonda
  aynı **bekleme süresini** (1,5 sn) verir.
- Önceki tur ucuzdur (üstel büyümede son tur baskındır) ve en iyi hamleyi sonraki tura
  **sıralama ipucu** olarak verir; bu yüzden toplam maliyet tek bir derin aramadan çok fazla değildir.
- Neden 64 düğüm? Kod yorumunda yazdığı gibi E4 + ordering ile bir düğüm ~60 µs sürüyor; her 1024
  düğümde kontrol edince arama süresini 60–80 ms aşıyordu (`context.ts:31–34`). Ölçülen en fazla
  aşım şimdi 28 ms (izin verilen 100 ms; `docs/RAPOR.md` 4.2, test: "respects the time limit (+100 ms)").

**Ders konusu:** slayt 22 (cutting off search) ve "Searching" bölümündeki iterative deepening search.

### 3.7 Değerlendirme fonksiyonları (E1–E4) ve BFS bölge hesabı

Derinlik sınırında oyun bitmemişse pozisyon bir sezgisel fonksiyonla puanlanır
(`src/ai/evaluate.ts:25–41`). `my` / `opp` = kırmızının / mavinin yasal hedef karo sayısı.

| Ad                    | Formül                                      | Kim kullanır       | Fikir                                |
| --------------------- | ------------------------------------------- | ------------------ | ------------------------------------ |
| E1 Hareket farkı      | `my − opp`                                  | Yavru, Penguen     | En basit ve hızlı ölçü               |
| E2 Temkinli           | `2·my − opp`                                | (kişilik varyantı) | Kendi alanını korumaya ağırlık       |
| E3 Saldırgan          | `my − 2·opp`                                | (kişilik varyantı) | Rakibi kısıtlamaya ağırlık           |
| E4 Ağırlıklı doğrusal | `w1·(my − opp) + w2·(bölge_my − bölge_opp)` | İmparator          | Hareket + uzun vadeli bölge kontrolü |

Ağırlıklar `w1 = 1`, `w2 = 0,5` (`evaluate.ts:13`).

**Bölge (BFS):** `src/ai/territory.ts`. Her iki penguenden ayrı bir **genişlik öncelikli arama**
yapılır (`bfsDistances`, `:6`); bir adım = bir kayma hamlesi. Bir karo, oraya **daha az hamlede**
ulaşan penguenin bölgesidir; eşitse tarafsızdır (`territory`, `:44`). Oyundaki "Bölge haritası"
düğmesi bu hesabı tahtaya boyar.

**Neden BFS?** Tüm kenarların ağırlığı eşit (her kayma 1 hamle). Ağırlıksız grafikte en kısa yolu
BFS bulur; Dijkstra ya da A* gereksizdir. Her pozisyonda iki BFS O(N² · 8 · N) ile ucuzdur.

**Neden sadece hareket sayısı yetmez?** Hareket farkı "şu an" kaç seçenek olduğunu söyler; bölge
ise tahta ikiye ayrıldığında **kimin daha uzun yaşayacağını** gösterir. Oyun sonları tam da böyle
kazanılır.

**w2 nasıl seçildi? (`npm run tune`, `docs/tuning.csv`)** Her w2 değeri, aynı aramayı E1 ile yapan
bir rakibe karşı 16 oyun oynadı (hamle başına 250 ms, tohumlu rastgele açılışlar, renkler
değiştirilerek):

|   w2 | E1'e karşı | Oran |
| ---: | ---------: | ---: |
|    0 |       6/16 |  %38 |
| 0,25 |       9/16 |  %56 |
|  0,5 |      10/16 |  %63 |
|    1 |       9/16 |  %56 |
|    2 |      10/16 |  %63 |

**Yorum:** w2 = 0'da E4 = E1 olduğundan beklenen oran %50'dir; 6/16 çıkması 16 oyunluk örneklemin
gürültüsünü gösterir. Bölge terimi eklenince oran %56–63'e çıkıyor: küçük ama tutarlı bir katkı.
0,5 ile 2 arasındaki fark bu örneklemle ayırt edilemiyor, bu yüzden başlangıç değeri 0,5 korundu.

**Ders konusu:** slayt 17–21 (heuristic evaluation, weighted linear function); BFS için
"Solving Problems by Searching".

### 3.8 Monte Carlo tree search (MCTS, UCT)

**Ne yapar:** Değerlendirme fonksiyonu **kullanmaz**. Her iterasyonda dört adım uygular
(`src/ai/mcts.ts:76`):

1. **Selection** (`mcts.ts:118–162`): Kökten aşağı, her düğümde **UCB1** değeri en yüksek çocuk
   seçilir (`mcts.ts:134`):

   `UCB1(n) = U(n)/N(n) + C · √( ln N(parent) / N(n) )`, `C = √2` (`mcts.ts:77`)

   İlk terim **sömürü** (bugüne kadarki kazanma oranı), ikinci terim **keşif** (az denenmiş
   hamleye şans).

2. **Expansion** (`mcts.ts:140–157`): Henüz denenmemiş bir hamle yeni çocuk olarak eklenir.
3. **Simulation / playout** (`mcts.ts:166`, `playout` `:201`): Oyun sonuna kadar oynanır.
4. **Back-propagation** (`mcts.ts:169–172`): Yoldaki her düğümde `N` bir artar; o düğüme giden
   hamleyi yapan oyuncu kazandıysa `U` de artar.

Süre (1,5 sn) bitince **en çok denenen** kök hamlesi oynanır (`bestChild`, `mcts.ts:99`). En
yüksek kazanma oranı yerine en çok ziyaret seçilir, çünkü az denenmiş bir hamlenin yüksek oranı
şans eseri olabilir; ziyaret sayısı daha güvenilir bir göstergedir.

**Playout politikası:** Tamamen rastgele değil: rastgele **3 hamle** çekilir, rakibe en az hamle
bırakanı oynanır (ucuz bir "heavy playout", `mcts.ts:207–217`). Saf rastgele playout da
`playout: 'random'` ile seçilebilir. Neden? Tamamen rastgele oyunlar gerçek oyunlara pek
benzemez; çok ucuz bir bilgi kırıntısı simülasyonları anlamlı hale getirir ama aramayı
yavaşlatmaz.

**Hız:** Tarayıcıda 1,5 saniyede yaklaşık 20.000–40.000 simülasyon (`docs/RAPOR.md` 3.7). Saat her
64 iterasyonda kontrol edilir (`mcts.ts:105`).

**Open-loop şans (Erime modu):** Şans olayı ağaçta düğüm olarak tutulmaz. Her iterasyon aşağı inerken
zarı **yeniden atar** (`rollChance`, `mcts.ts:191`, çağrı `:123` ve `:203`). Böylece bir düğümün
istatistikleri, oraya giden yolda olabilecek bütün erimelerin ortalaması olur. Bir erime bir
hamleyi imkânsız kılabileceği için her ziyarette yasallık kontrol edilir (`mcts.ts:132`). Bu,
şans düğümlerini açıkça modelleyen "closed-loop" ağaçtan çok daha basittir ve dallanmayı patlatmaz.

**Panelde:** "En çok denenen hamleler" çubukları N'i, yüzdeler U/N'i gösterir. **MCTS ısı haritası**
her hedef karoya giden simülasyonların payını tahtaya çizer. Kazanma oranı, diğer seviyelerle aynı
ölçekte görünsün diye `(w − 0,5) · 40` ile puana çevrilir (`src/ai/search.ts:30`).

**Neden eklendi?** Alpha-beta'nın tam karşıtı bir yaklaşımı göstermek için: alan bilgisi
(eval) yok, derinlik sınırı yok, sadece kurallar ve istatistik. Arena bu iki dünyayı
karşılaştırmayı sağlıyor (3.13).

**Ders konusu:** slayt 28–31.

### 3.9 Expectiminimax (şanslı oyunlar)

**Ne yapar:** MAX ve MIN düğümlerinin arasına **CHANCE** düğümleri ekler. Şans düğümünün değeri,
çocuklarının **olasılıkla ağırlıklı ortalamasıdır**.

```text
EXPECTIMINIMAX(s) =
  UTILITY(s)                               IS-TERMINAL(s) ise
  max_a EXPECTIMINIMAX(RESULT(s, a))       TO-MOVE(s) = MAX ise
  min_a EXPECTIMINIMAX(RESULT(s, a))       TO-MOVE(s) = MIN ise
  Σ_r P(r) · EXPECTIMINIMAX(RESULT(s, r))  s bir CHANCE düğümüyse
```

**Nerede:** `src/ai/expectiminimax.ts:51` (`expectiminimax`), `:69` (`node`). Şans düğümü kolu
`:102–123`; sonuçlar ve olasılıklar motordan gelir (`meltOutcomes`, `src/engine/melt.ts:66`;
`applyMelt`, `:73`). Zamanlı sürüm `expectiDeepening` (`expectiminimax.ts:193`).

**Uygulama ayrıntıları:**

- MAX ve MIN düğümleri arasında **alpha-beta budaması sürer** (`expectiminimax.ts:151`).
- Ama bir şans düğümünün ortalaması için her sonucun **tam** değeri gerekir. Bu yüzden her sonuç
  `(−∞, +∞)` penceresiyle aranır (`:107–118`); budama şans düğümünü geçmez.
- Derinlik sınırı yalnız MAX/MIN hamlelerini sayar (`isCutoff(plies)`, `:125`); şans düğümleri
  "bedava"dır.
- Erken durma yalnız **kesin** sonuçta olur. Değer ±WIN/2'yi geçince aynı derinlik bir kez
  daha aranır, bu sefer her erime kazanıyor görünen tarafın aleyhine sayılır; o da kazanç
  diyorsa sonuç kesindir (`certain`). Yalnız bir eşiğe bakmak yetmez: iç içe şansla %99'luk bir
  kazanç da WIN'e çok yaklaşır.
- Bu modda transposition table kullanılmaz.

**Neden Erime modu için gerekli?** Erime modunda bir hamlenin sonucu zara bağlıdır. Minimax zarı da
"rakip" gibi görüp **en kötü** sonucu varsayardı: çatlak bir karoya basan her hamleyi (7 erimeden
birinde batsa bile) tamamen reddederdi. Expectiminimax riski ihtimaliyle tartar.

**Örnek (`docs/RAPOR.md` 3.8):** 7 çatlak kalmışken çatlak bir karoya kayan bir hamlenin değeri
yaklaşık `−10.000 / 7 ≈ −1.429` çıkar: 7 erimeden birinde AI batar, diğer altısında oyun normal
devam eder. Bu değer kötüdür ama diğer hamleler daha da kötüyse AI bu riski alabilir.

**Doğrulama:** `tests/melt.test.ts`, budamalı sürümün değerini budamasız literal bir
EXPECTIMINIMAX uygulamasıyla 15 rastgele pozisyonda ve 1–3 derinlikte birebir karşılaştırır.
Ayrıca çatlaksız pozisyonda expectiminimax = alpha-beta olduğu ve kesin erimede AI'ın son çatlak
karoya basmadığı test edilir.

**Panelde:** Ağaçta şans düğümleri **daire** olarak çizilir (AIMA gösterimi); her dal "E4 erir ·
%14" gibi eriyen karoyu ve ihtimalini gösterir. Puan yerine "Kazanma ihtimalim ≈%…" gösterilir.

**Ders konusu:** slayt 32–33 (stochastic games).

### 3.10 Arama izi (trace) ve görselleştirmeler

Algoritmalar görselleştirme yapmaz, sadece bir **olay kaydı** yazar: `enter`, `leaf`, `update`,
`prune`, `exit` (`src/ai/trace.ts`). Üç modu var: `off` (sadece sayaç), `summary` (kök + 2 seviye,
oyun içi) ve `full` (her şey, ≤ 5.000 olay, Eğitim Modu). Zihin Paneli ağacı (`src/ai/tree.ts`),
Hayalet Penguenler (`src/ai/ghosts.ts`) ve Eğitim Modu açıklamaları (`src/training/explain.ts`)
hepsi bu kaydı okur. Sunum cümlesi: _"Ekranda gördüğünüz her şey AI'ın gerçekten hesapladığı şey."_
Testler bunu doğrular: `enter` sayısı = düğüm sayacı, budanan hamle toplamı = budanan çocuk
sayacı, ağaçtaki yeşil yol = oynanan hamle, her hayalet dizisi trace'te var ve yasal.

Hayaletler yalnız minimax/alpha-beta ailesinde oynatılır; MCTS'in trace'i yoktur, expectiminimax
dizileri şans düğümlerinden geçer (`src/state/gameStore.ts:315`).

### 3.11 Web Worker'da arama

AI ayrı bir iş parçacığında (Web Worker) çalışır (`src/ai/ai.worker.ts`). Arama senkron ve 1,5
saniye CPU harcar; ana iş parçacığında çalışsa animasyonlar ve tıklamalar donardı. İptal (yeni oyun,
menüye dönme) worker'ı **sonlandırıp** yenisini açarak yapılır (`src/state/aiClient.ts:46–53`),
çünkü senkron bir aramayı içeriden durdurmanın başka güvenli yolu yoktur. "Minimax ile karşılaştır"
ayrı, kısa ömürlü bir worker'da çalışır (`aiClient.ts:61`) ve oyun AI'ını bloklamaz; minimax üstel
olduğu için en fazla 4 derinlikte karşılaştırır (`src/ui/screens/GameScreen.tsx:351–355`).

### 3.12 Renk aynalama (`swapColors`)

**Ne yapar:** Aynı pozisyonu renkler yer değiştirmiş olarak döndürür: mavi ↔ kırmızı konumları,
sıradaki oyuncu, batan penguen; hash yeniden hesaplanır (`src/engine/melt.ts:115`).

**Neden?** Bütün arama kodu "kırmızı = MAX" varsayımıyla yazıldı (eval, utility, trace hep
kırmızının gözünden). Mavi tarafı da bir AI'ın oynaması gerektiğinde (AI vs AI arenası,
self-play, tune scriptleri) aramayı iki kez yazmak yerine pozisyon aynalanır, aranır ve dönen hamle
gerçek tahtada oynanır (`src/state/gameStore.ts:293–297`, `scripts/arena.ts:51`). Hamlenin
koordinatları değişmez; sadece "kimin penguen olduğu" değişir. Oyun simetrik olduğundan bu
dönüşüm oyunun değerini korur. Test: "swapColors keeps the cracks and mirrors the sunk penguin".

### 3.13 Sonuçların yorumu

#### Benchmark: minimax → alpha-beta → ordering → TT (`npm run bench`, `docs/bench.csv`)

20 sabit test pozisyonu (7 açılış, 7 orta oyun, 6 oyun sonu), derinlik 6, eval E1:

| Varyant                    | Toplam düğüm | Minimax'a göre | Toplam süre | Açılışlarda etkin dallanma b* |
| -------------------------- | -----------: | -------------: | ----------: | ----------------------------: |
| Minimax                    |   38.946.497 |           %100 |     24,7 sn |                          12,8 |
| Alpha-beta                 |      815.686 |           %2,1 |     0,59 sn |                           6,9 |
| Alpha-beta + move ordering |      141.479 |          %0,36 |     0,29 sn |                           5,1 |
| Alpha-beta + ordering + TT |      140.748 |          %0,36 |     0,31 sn |                           5,0 |

- **Dört varyant da 20 pozisyonun hepsinde aynı puanı buluyor.** Budama sonucu değiştirmez,
  yalnız işi azaltır. (Bazı pozisyonlarda farklı ama **eşit değerli** bir hamle seçilebilir; örn.
  açılış-1'de G7-G5 ve G7-E5, ikisi de −1.)
- En çarpıcı örnek: açılış-1'de minimax 16.134.553 düğüme 9,5 sn'de bakarken, sıralamalı
  alpha-beta 45.439 düğüme ~0,1 sn'de bakıyor.
- Etkin dallanma çarpanı b* = N^(1/d). Mükemmel sıralamada beklenen değer √12,8 ≈ 3,6 olurdu
  (O(b^m) → O(b^(m/2))). Bizim sıralamamız 5,0 ≈ 12,8^0,64 ile bu sınıra epey yaklaşıyor.
- TT'nin derinlik 6'daki ek katkısı küçük; nedeni 3.5'te.
- Oyun sonunda ağaç zaten küçüktür, yöntemler arasında fark kapanır (örn. son-2'de hepsi 3 düğüm).

#### Oyun içi örnek

Penguen seviyesinde 6. hamlede "Minimax ile karşılaştır": minimax 25.667, alpha-beta 2.220 düğüm,
"Aynı hamle, %91 daha az düşünerek" (`docs/RAPOR.md` 4.2).

#### Self-play

İmparator vs Penguen (`npm run selfplay`, 20 oyun, yarısına İmparator başlıyor): İmparator **20/20**
kazandı; süre limitinin en fazla aşımı 28 ms.

#### AI vs AI arenası (`npm run arena`, `docs/arena.csv`)

Her eşleşme 10 oyun (Erime modunda Fok – İmparator 40 oyun); iki taraf da oyunların yarısına başlar.

| Eşleşme                   | Mod    | Tahta | Sonuç   | Ortalama hamle |
| ------------------------- | ------ | ----- | ------- | -------------- |
| 🦭 Fok – 🐧 Penguen       | Klasik | 7×7   | 9 – 1   | 34,8           |
| 🦭 Fok – 🐧 Penguen       | Erime  | 7×7   | 7 – 3   | 29,0           |
| 🦭 Fok – 👑 İmparator     | Klasik | 7×7   | 1 – 9   | 33,0           |
| 🦭 Fok – 👑 İmparator     | Erime  | 7×7   | 17 – 23 | 30,3           |
| 🦭 Fok – 👑 İmparator     | Klasik | 9×9   | 0 – 10  | 55,1           |
| 👑 İmparator – 🐧 Penguen | Erime  | 7×7   | 9 – 1   | 27,2           |

**Neden Fok Penguen'i yeniyor?** Penguen 4 hamle derinliğe **sabitlenmiş** ve basit bir eval (E1)
kullanıyor; 4 hamlenin ötesindeki tuzakları hiç göremez (ufuk etkisi). MCTS ise her simülasyonda
oyunu **sonuna kadar** oynar; derinlik sınırı yoktur. Bu oyunda kazanç "uzun vadede kimin daha çok
alanı olduğu"na bağlı olduğundan, sonuna kadar oynayan simülasyonlar sığ bir aramadan daha iyi
bilgi verir.

**Neden İmparator Fok'u yeniyor?** İmparator iterative deepening ile aynı 1,5 sn'de çok daha derine
iner (ordering + TT sayesinde) ve E4'teki **BFS bölge terimi** tam olarak "uzun vadede kimin alanı
büyük" sorusunun iyi ve **deterministik** bir tahminidir. MCTS'in simülasyonları yarı rastgele
olduğu için gürültülüdür; bu tahta boyutunda iyi bir eval + derin arama, gürültülü istatistikten
daha güvenilir. 9×9'da da sonuç değişmiyor (0 – 10).

**Neden Erime modunda fark küçülüyor?** Fok, İmparator'a karşı Klasik'te 1/10, Erime'de 17/40
alıyor (küçük örneklem, eğilim olarak okunmalı). Şans iki tarafın da hesabını bozar;
ayrıca expectiminimax şans düğümleri yüzünden aynı sürede **daha sığ** arar (her şans düğümü
dallanmayı çatlak sayısı kadar çarpar ve budama şans düğümünü geçmez), MCTS ise şansı
simülasyonlarında doğal olarak örnekler. Aynı etki Fok–Penguen'de de görülür (9 – 1 → 7 – 3):
şans, güçlü olanın avantajını biraz törpüler.

---

## 4. Müfredatla eşleme

| Ders konusu                             | Oyundaki karşılığı                                                                                                                                                                                                                                                                                                                                                 | Durum             |
| --------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ | ----------------- |
| **Giriş / tarihçe**                     | Oyun oynayan AI'ın klasik çizgisi: minimax (von Neumann), alpha-beta, Deep Blue tarzı derin arama + eval (İmparator), MCTS (Go programları, AlphaGo'nun temeli) (Fok). Sunumda bu hikâye seviyelerle anlatılabilir.                                                                                                                                                | Anlatım düzeyinde |
| **Problem çözme (problem formulation)** | Durum (`GameState`), başlangıç durumu, eylemler, geçiş modeli, hedef/terminal testi: `src/engine/` (3.1).                                                                                                                                                                                                                                                          | Var               |
| **Arama (uninformed / informed)**       | **BFS**: bölge hesabı (`territory.ts`). **Iterative deepening**: İmparator (`iterative.ts`). Sezgisel fonksiyonlar (E1–E4) = informed search'teki heuristic fikrinin oyun karşılığı.                                                                                                                                                                               | Var               |
| **CSP (Constraint Satisfaction)**       | Oyunda bir CSP çözücü **yoktur**. Kısıta en yakın yer, Erime modunda çatlak yerleşimidir: "nokta simetrik, köşelere ve komşularına değil, merkeze değil" kısıtları doğrudan inşa ile sağlanır (`melt.ts:18–46`); arama ile değil. Eğitim Modu'ndaki "Slayt 11" pozisyonu da istenen ağaç şeklini sağlayan bir pozisyonun taranmasıyla (generate-and-test) bulundu. | Yok (dürüstçe)    |
| **Oyun oynama (Adversarial Search)**    | Projenin merkezi: minimax, alpha-beta, move ordering, TT, eval, cutoff, iterative deepening, MCTS, expectiminimax (Bölüm 3).                                                                                                                                                                                                                                       | Tam               |
| **Yapay Sinir Ağları**                  | Oyunda sinir ağı **yoktur**. En yakın şey, E4'ün **ağırlıklı doğrusal** fonksiyonu ve ağırlığın self-play ile ayarlanmasıdır (`scripts/tune.ts`); bu tek katmanlı doğrusal bir modele benzer ama gradyanla değil ızgara aramayla ayarlanır.                                                                                                                        | Yok (dürüstçe)    |

**Olası genişletmeler:**

- **CSP:** Erime modunda çatlak yerleşimini gerçek bir CSP olarak kurmak: değişkenler = çatlak
  konumları, kısıtlar = simetri, köşelere uzaklık, "iki oyuncunun BFS uzaklığına eşit risk",
  birbirine komşu olmama; backtracking + forward checking ile çözmek. Ya da Eğitim Modu için
  "istenen budama şeklini veren pozisyonu bul" problemini CSP olarak ifade etmek.
- **Yapay sinir ağı:** Self-play oyunlarından (`scripts/selfplay.ts`, `scripts/arena.ts`)
  (pozisyon, sonuç) çiftleri toplayıp küçük bir değer ağı eğitmek ve E4'ün yerine kullanmak; ya da
  AlphaZero tarzında ağın çıktısını MCTS'te playout yerine/öncül (prior) olarak kullanmak. Daha
  basit adım: E4 ağırlıklarını lojistik regresyon (tek nöronlu ağ) ile oyun sonuçlarından öğrenmek.
- **Dersten kapsam dışı bırakılanlar:** Quiescence search ve horizon effect (slayt 23–25; bu
  oyunda "taş alma" gibi değerlendirmeyi aniden değiştiren hamle yok), forward pruning ve ProbCut
  (slayt 26–27).

---

## 5. Teknolojiler, proje yapısı ve mimari

### 5.1 Kullanılan teknolojiler (`package.json` ile doğrulandı)

| Teknoloji                                    | Sürüm (package.json)        | Ne için                                                      | Neden seçildi                                                                                                                    |
| -------------------------------------------- | --------------------------- | ------------------------------------------------------------ | -------------------------------------------------------------------------------------------------------------------------------- |
| **TypeScript**                               | ^5.9.3                      | Bütün kod                                                    | Oyun durumu, hamle ve trace olayları gibi yapılarda tip güvenliği; hataları derlemede yakalar                                    |
| **Vite**                                     | ^8.4.0                      | Geliştirme sunucusu ve derleme                               | Çok hızlı dev sunucusu, Web Worker'ı (`new URL(..., import.meta.url)`) kendiliğinden paketler, statik çıktı GitHub Pages'e uygun |
| **React**                                    | ^19.3.1                     | Ekranlar, paneller, ağaç                                     | Bileşen tabanlı arayüz; tahta ve ağaç SVG olarak React içinde çizilir                                                            |
| **zustand**                                  | ^5.1.0                      | Tek oyun deposu (`src/state/gameStore.ts`)                   | Redux'a göre çok az kod; tek bir store, hook ile erişim; ayarlar `localStorage`'a kaydedilir                                     |
| **framer-motion**                            | ^14.14.0                    | Animasyonlar                                                 | Kayma, çatlama, panel ve ağaç geçişleri, ekran geçişleri (`AnimatePresence`)                                                     |
| **Web Worker** (tarayıcı API'si)             | —                           | AI araması                                                   | AI düşünürken arayüz donmaz (3.11)                                                                                               |
| **SVG**                                      | —                           | Tahta, ağaç, oklar                                           | 49–81 karo ve ~150 ağaç düğümü için yeterli, ölçeklenebilir, CSS/animasyonla kolay                                               |
| **Vitest**                                   | ^5.1.2                      | Birim testleri                                               | Vite ile aynı yapılandırma, hızlı, TypeScript'i doğrudan çalıştırır                                                              |
| **ESLint** + typescript-eslint + react-hooks | ^10.16.0 / ^8.74.0 / ^7.1.1 | Statik analiz                                                | Hook kurallarının ihlali gibi hataları yakalar; CI'da zorunlu                                                                    |
| **Prettier**                                 | ^3.10.1                     | Kod biçimi                                                   | Tek tip biçim (`singleQuote`, `printWidth: 100`)                                                                                 |
| **tsx**                                      | ^4.23.15                    | Scriptler (`bench`, `arena`, `tune`…)                        | TypeScript scriptlerini derlemeden Node'da çalıştırır; motor ve AI kodu aynen tekrar kullanılır                                  |
| **GitHub Actions**                           | Node 22                     | CI/CD (`.github/workflows/deploy.yml`)                       | Her push/PR'da `npm ci → lint → test → build`; `main`'de otomatik yayın                                                          |
| **GitHub Pages**                             | —                           | Yayın                                                        | Ücretsiz statik hosting; hoca ve sınıf yalnız bir linke tıklayarak oynar (`base: '/penguins/'`, `vite.config.ts`)                |
| **Python** (Pillow, numpy, scipy)            | —                           | Tasarım dosyalarını içe aktarma (`scripts/import_assets.py`) | Ham görsellerden saydam, küçültülmüş WebP üretir; oyunun parçası değildir                                                        |

Playwright **bağımlılık olarak yoktur**; rapordaki not, arayüzün Playwright ile 1280×720,
1366×768 ve 1920×1080 çözünürlüklerde Chromium'da elle denendiğini söyler. Otomatik bir UI test
paketi yoktur.

Ek küçük teknik seçimler: tohumlu **mulberry32** PRNG (Zobrist tabloları, çatlak yerleşimi, Yavru'nun
rastgele seçimi, MCTS; tekrarlanabilirlik için), `Uint8Array` ile tahta (hızlı kopyalama),
`virtual:asset-list` adlı küçük bir Vite eklentisi (tasarım dosyası varsa onu, yoksa placeholder'ı
kullanır, `vite.config.ts`).

### 5.2 Proje yapısı

```text
penguins/
├── src/
│   ├── engine/        Oyun kuralları, saf TS (React bilmez)
│   │   ├── types.ts       GameState, Move, Player
│   │   ├── board.ts       indeks, sınır kontrolü, koordinat adları (A1…)
│   │   ├── moves.ts       DIRS, movesFor, countMoves, ACTIONS
│   │   ├── rules.ts       S0, RESULT, IS-TERMINAL, UTILITY, WIN
│   │   ├── hash.ts        Zobrist hashing, mulberry32
│   │   └── melt.ts        Erime modu: çatlaklar, şans olayı, swapColors
│   ├── ai/            Arama algoritmaları, saf TS
│   │   ├── minimax.ts, alphabeta.ts, ordering.ts, transposition.ts, iterative.ts
│   │   ├── evaluate.ts (E1–E4), territory.ts (BFS)
│   │   ├── mcts.ts (UCT), expectiminimax.ts
│   │   ├── context.ts (cutoff, zaman), stats.ts (sayaçlar), levels.ts (seviyeler)
│   │   ├── search.ts      tek giriş noktası: seviyeye ve moda göre algoritma seçer
│   │   ├── trace.ts, tree.ts, ghosts.ts   arama kaydı ve ondan türeyen ağaç/hayaletler
│   │   ├── ai.worker.ts   Web Worker girişi
│   │   └── testPositions.ts  benchmark ve testlerin 20 sabit pozisyonu
│   ├── state/         gameStore.ts (zustand), aiClient.ts (worker istemcisi), ghostTimeline.ts
│   ├── training/      Eğitim Modu: hazır pozisyonlar, tam trace ile çalıştırma, Türkçe açıklama, ağaç yerleşimi
│   └── ui/            App, screens/ (Menü, Oyun, Eğitim), components/ (Board, MindPanel, TreeView, Penguin…),
│                      assets/ (manifest), theme.ts, styles.css, strings.ts (bütün metinler)
├── tests/             Vitest testleri (8 dosya, 84 test)
├── scripts/           bench, selfplay, arena, tune, charts, assets, import_assets.py
├── public/assets/     oyunun kullandığı WebP/SVG dosyaları, theme.json
├── design/originals/  tasarımcının ham dosyaları (oyuna dahil edilmez)
├── docs/              RAPOR, PLAN, TODO, bu rehber, CSV sonuçları, grafikler, ekran görüntüleri
├── presentation/      sunum (PDF + PPTX) ve onu üreten scriptler
└── .github/workflows/ deploy.yml (CI + GitHub Pages)
```

**Temel ilke:** `engine/` ve `ai/` React, DOM ya da arayüz bilmez. Bu sayede aynı kod tarayıcıda
(worker içinde), testlerde ve Node scriptlerinde (bench, arena) **değiştirilmeden** çalışır.
Görselleştirme yalnız trace üzerinden yapılır.

### 5.3 Mimari akış

```mermaid
flowchart LR
  U[Oyuncu: karoya tıklar] --> B[Board.tsx]
  B -->|playMove| S[(gameStore<br/>zustand)]
  S -->|history'ye yeni durum| G[GameScreen]
  G -->|sıra AI'da: runAI| S
  S -->|"requestSearch · mavi AI ise swapColors"| C[aiClient.ts]
  C -->|postMessage| W[ai.worker.ts<br/>Web Worker]
  W --> X["search.ts<br/>seviye + mod → algoritma"]
  X --> M[minimax / alpha-beta<br/>iterative deepening<br/>expectiminimax / MCTS]
  M --> E[engine: actions, result,<br/>isTerminal, utility, eval]
  M -->|olaylar| T[Trace<br/>enter/leaf/update/prune/exit]
  W -->|progress: canlı sayaçlar| C
  W -->|result: hamle + istatistik + trace| C
  C --> S
  S -->|lastSearch| P[MindPanel<br/>sayaçlar, ağaç, karşılaştırma]
  S -->|ghostSequences trace'ten| H[Hayalet Penguenler]
  S -->|hamle oynanır| B
```

Akış kısaca: tıklama → store yeni durumu ekler → sıra AI'daysa store worker'a durumu gönderir →
worker `search()` ile doğru algoritmayı seçer → algoritma motoru kullanarak arar ve trace yazar →
sonuç store'a döner → panel, ağaç ve hayaletler trace'ten çizilir → hamle tahtada oynanır.

---

## 6. Testler ve araçlar

### 6.1 npm komutları

| Komut                                                                    | Ne yapar                                                                                           |
| ------------------------------------------------------------------------ | -------------------------------------------------------------------------------------------------- |
| `npm install`                                                            | Bağımlılıkları kurar                                                                               |
| `npm run dev`                                                            | Vite geliştirme sunucusu                                                                           |
| `npm test`                                                               | Vitest testleri (tek sefer); `npm run test:watch` izleme modu                                      |
| `npm run build`                                                          | `tsc -b` ile tip kontrolü + `vite build` → `dist/`                                                 |
| `npm run preview`                                                        | Derlenmiş sürümü yerelde sunar                                                                     |
| `npm run lint` / `npm run format`                                        | ESLint / Prettier                                                                                  |
| `npm run bench`                                                          | Minimax / alpha-beta / +ordering / +TT karşılaştırması, 20 pozisyon, derinlik 6 → `docs/bench.csv` |
| `npm run selfplay`                                                       | İmparator vs Penguen, 20 oyun; süre aşımını da raporlar                                            |
| `npm run arena -- 10 fok imparator --melt --size 7 --csv docs/arena.csv` | AI vs AI, başsız (headless); sonuçları CSV'ye ekler                                                |
| `npm run tune`                                                           | E4 ağırlığı w2'yi self-play ile dener → `docs/tuning.csv`                                          |
| `npm run charts`                                                         | Rapor grafiklerini üretir → `docs/charts/*.svg`                                                    |
| `npm run assets`                                                         | Hangi tasarım dosyaları geldi, hangileri hâlâ placeholder                                          |

### 6.2 Testler (`npm test`: 8 dosya, **84 test**, hepsi geçiyor)

| Dosya                    | Test | Neyi doğrular                                                                                                                                                                                                                                                                             |
| ------------------------ | ---: | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `tests/engine.test.ts`   |    9 | Başlangıçta 17 hamle, koordinat adları, kırık karo/penguen/kenar engelleri, `result`'ın yalnız başlangıç karosunu kırması ve eski durumu değiştirmemesi, terminal + utility, hash tutarlılığı, 1.000 rastgele oyunun N² − 2 hamlede bitmesi                                               |
| `tests/ai.test.ts`       |   28 | 20 pozisyonda minimax = alpha-beta = +ordering = +ordering+TT (aynı değer); tek hamlede kazanmayı bulma ve kaybı önleme; trace tutarlılığı ve determinizm; zaman limiti (+100 ms); BFS bölgesinin simetrisi; panel sayıları = benchmark sayıları                                          |
| `tests/melt.test.ts`     |   11 | Çatlakların simetrik yerleşimi, her tur sonunda şans olayı, batan penguenin kaybetmesi, swapColors; budamalı expectiminimax = literal EXPECTIMINIMAX; çatlaksızken = alpha-beta; kesin erimede çatlaktan kaçma; MCTS'in tek hamlede kazanmayı bulması ve iki modda yasal hamle döndürmesi |
| `tests/training.test.ts` |   16 | Eğitim pozisyonları; "Slayt 11"de budamanın C'de olması; "Kötü sıralama"da sıralamasız budama olmaması; her pozisyon/derinlikte minimax ≥ alpha-beta ve her olayın açıklanması; geri adım = yeniden hesaplama                                                                             |
| `tests/tree.test.ts`     |    2 | Ağaçtaki yeşil yol = oynanan hamle (Penguen ve İmparator)                                                                                                                                                                                                                                 |
| `tests/ghosts.test.ts`   |    1 | Her hayalet dizisi trace'te gerçekten var ve yasal                                                                                                                                                                                                                                        |
| `tests/debug.test.ts`    |   13 | `docs/DEBUG_RAPORU.md`'deki hataların regresyon testleri; fuzz: rastgele oyunlarda hash/swap/bitiş değişmezleri, alpha-beta ve ID = minimax, expectiminimax = tanım                                                                                                                       |
| `tests/certain.test.ts`  |    4 | Expectiminimax'ta "kesin sonuç" tanımı (en kötü erimede de kazanç); worker hatasında yedek hamle oynanması                                                                                                                                                                                |

CI (`.github/workflows/deploy.yml`) her push ve PR'da `npm ci → npm run lint → npm test → npm run
build` çalıştırır; `main` dalında `dist/` GitHub Pages'e yüklenir. Yani testleri geçmeyen bir
sürüm yayına çıkamaz.

---

## 7. Sunum için: olası sorular ve demo akışı

### 7.1 Olası hoca soruları ve kısa cevaplar

1. **Bu oyun neden minimax için uygun?**
   İki kişilik, sıfır toplamlı, deterministik ve tam bilgili; beraberlik yok ve en fazla N² − 2
   hamlede bitiyor. Ağaç sonlu, utility net (kaybeden belli).

2. **Alpha-beta sonucu değiştirir mi? Nasıl kanıtladınız?**
   Değiştirmez, sadece hesabı azaltır. 20 sabit pozisyonda minimax, alpha-beta, +ordering ve
   +ordering+TT'nin aynı değeri bulduğu testlerle doğrulanıyor. Derinlik 6'da düğüm sayısı
   38,9 milyondan 141 bine iniyor (%0,36).

3. **Move ordering neden bu kadar fark ediyor?**
   Alpha-beta en iyi hamleye erken bakarsa sınırlar (α, β) erken daralır ve daha çok dal budanır.
   Bizim sıralamamızla etkin dallanma 12,8'den 5,0'a iniyor; teorik sınır √12,8 ≈ 3,6.

4. **Transposition table neden benchmark'ta az etkili?**
   Bu oyunda bir transposition için en az 6 ply gerekiyor (bir penguenin aynı karoları farklı
   sırayla gezmesi). Derinlik 6'da çok az isabet oluyor (20 pozisyonda 232). Asıl katkısı iterative
   deepening turları arasında en iyi hamleyi taşımak.

5. **Zobrist hashing nedir, neden kullandınız?**
   Her (karo, özellik) çiftine rastgele bir sayı verip pozisyonu bunların XOR'u olarak temsil etmek.
   Hamlede sadece değişen parçalar XOR'lanır; O(1) güncelleme, 52 bitlik anahtarla ihmal edilebilir
   çarpışma.

6. **Süre dolunca yarım kalan arama ne oluyor?**
   Atılıyor; son **tamamlanan** derinliğin hamlesi oynanıyor. Derinlik 1 süre sınırsız, yani her
   zaman bir hamle var. Saat her 64 düğümde kontrol ediliyor; ölçülen en fazla aşım 28 ms.

7. **E4'teki ağırlıkları nasıl seçtiniz?**
   Self-play ile: her w2 değeri E1 kullanan aynı aramaya karşı 16 oyun oynadı. Bölge terimi
   eklenince oran %38'den %56–63'e çıktı; 0,5–2 arası ayırt edilemedi, 0,5 korundu. Örneklem küçük,
   daha çok oyunla (`npm run tune 100`) kesinleştirilebilir.

8. **MCTS'te neden en yüksek kazanma oranı değil de en çok denenen hamle seçiliyor?**
   Az denenmiş bir hamlenin oranı şans eseri yüksek olabilir. UCB1 iyi hamleleri zaten daha çok
   dener; ziyaret sayısı daha güvenilir bir göstergedir (slayt 31).

9. **C = √2 nereden geliyor?**
   UCB1'in ders kitabındaki teorik değeri; ödüller [0, 1] aralığındayken keşif ile sömürüyü dengeler.
   Kodda ayarlanabilir (`mcts.ts:77`).

10. **Fok neden Penguen'i yeniyor ama İmparator'a kaybediyor?**
    Penguen 4 hamlede kör; MCTS oyunu sonuna kadar oynuyor ve uzun vadeli tuzakları görüyor (9 – 1).
    İmparator ise aynı sürede çok daha derin arıyor ve BFS bölge terimiyle uzun vadeyi
    deterministik ve iyi tahmin ediyor; bu, yarı rastgele simülasyonlardan daha güvenilir (1 – 9).

11. **Erime modunda minimax neden yetmez?**
    Minimax zarı da düşman gibi görür, her riskli hamleyi en kötü sonuca göre reddeder.
    Expectiminimax her sonucu olasılığıyla tartar. Örnek: 7 çatlaktan birine basmanın değeri
    ≈ −10.000/7 ≈ −1.429, yani "kötü ama ölümcül değil".

12. **Şans düğümlerinde alpha-beta nasıl çalışıyor?**
    MAX/MIN arasında budama sürüyor ama şans düğümünün ortalaması için her sonucun tam değeri
    gerekiyor; bu yüzden her sonuç (−∞, +∞) penceresiyle aranıyor, budama şans düğümünü geçmiyor.
    Budamasız literal sürümle 15 pozisyon × 3 derinlikte aynı değer test ediliyor.

13. **MCTS şanslı oyunu nasıl ele alıyor?**
    Open-loop: şans olayı ağaçta düğüm değil; her iterasyon aşağı inerken zarı yeniden atıyor.
    Düğüm istatistikleri bütün olası erimelerin ortalaması oluyor. Erime bir hamleyi imkânsız
    kılabildiği için her ziyarette yasallık kontrol ediliyor.

14. **Mavi tarafı oynayan AI nasıl çalışıyor (arena)?**
    Arama hep kırmızı = MAX için yazıldı. Mavi için pozisyon `swapColors` ile aynalanıyor, aranıyor,
    çıkan hamle gerçek tahtada oynanıyor. Oyun simetrik olduğu için değer korunuyor.

15. **Ekranda gösterilenler gerçekten AI'ın hesabı mı?**
    Evet. Algoritmalar sadece bir olay kaydı (trace) yazıyor, bütün görselleştirmeler bunu okuyor.
    Testler trace'teki düğüm ve budama sayılarının sayaçlarla, yeşil yolun oynanan hamleyle ve her
    hayalet dizisinin trace'le eşleştiğini kontrol ediyor.

16. **CSP ve yapay sinir ağları projede var mı?**
    Hayır, dürüstçe yok. Kısıta en yakın yer çatlakların simetrik yerleşimi, sinir ağına en yakın
    yer E4'ün ağırlıklı doğrusal fonksiyonu. Genişletme olarak çatlak yerleşimini CSP ile çözmek ve
    self-play verisinden bir değer ağı eğitip E4'ün yerine koymak mümkün (Bölüm 4).

### 7.2 Beş dakikalık demo akışı

| Süre      | Ne gösterilir                                                                                                                                                                           | Söylenecek ana cümle                                                               |
| --------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ---------------------------------------------------------------------------------- |
| 0:00–0:40 | Menü: seviye kartları, modlar, tahta boyutu. "Nasıl Oynanır" penceresi.                                                                                                                 | "Kayarak hareket, arkada eriyen buz, hamlesi kalmayan düşer."                      |
| 0:40–1:50 | **Penguen**'e karşı birkaç hamle. Hayalet Penguenler açık. Zihin Paneli: düşünülen durum, budanan dal. Ağaçta bir düğümün üstüne gelip tahtada önizleme. **"Minimax ile karşılaştır"**. | "Aynı hamle, yüzde 90 civarı daha az düğümle. Ekrandaki her şey gerçek trace."     |
| 1:50–2:50 | **Eğitim Modu → Slayt 11**: adım adım oynat, C'nin ilk cevabında budama ✂️. Sonra "Kötü sıralama" + "Move ordering" aç/kapa.                                                            | "Derste gördüğümüz şeklin birebir aynısı; sıralama budamayı yaratıyor."            |
| 2:50–3:40 | **İmparator**'a karşı bir iki hamle: "N hamle ileriyi gördüm", "hafızamdan hatırladım" sayaçları. **Bölge haritası**'nı aç.                                                             | "Iterative deepening 1,5 sn'de derinleşiyor; E4 bu BFS bölgelerini de sayıyor."    |
| 3:40–4:20 | **Erime modu**: bir erime anı, ağaçta daire şeklindeki şans düğümleri ve "%14" gibi ihtimaller, "Kazanma ihtimalim".                                                                    | "Minimax en kötüyü varsayardı; expectiminimax riski ihtimaliyle tartıyor."         |
| 4:20–5:00 | **AI vs AI**: Fok (mavi) vs İmparator (kırmızı), MCTS ısı haritası. Arena tablosunu (bu rehberde 3.13) göster.                                                                          | "Eval'siz MCTS sığ alpha-beta'yı yener, iyi eval'li derin alpha-beta'ya kaybeder." |

**Yedek plan:** İnternet yoksa `npm run dev` ile yerelde açın. AI vs AI yavaş görünürse sadece
skor tablosunu gösterip `docs/arena.csv` sonuçlarıyla anlatın.
