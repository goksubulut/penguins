# Debug Raporu

Fok karakteri eklendikten sonra (commit `888d61d`) tüm kod tabanı tarandı: kurallar, arama
algoritmaları, store / Web Worker akışı, ekranlar ve Eğitim Modu. Bu dosya yalnız **yeniden
üretilen ya da kodla kanıtlanabilen** hataları listeler. Şüpheler ve bilinen sınırlar ayrı
bölümdedir. Satır numaraları düzeltmeden önceki koda (`888d61d`) göredir.

## Nasıl arandı

- **Başlangıç durumu:** `npx tsc -b`, `npm run lint`, `npm test` (65 test), `npm run build`
  temizdi.
- **Motor fuzz'ı:** 4×4–9×9, klasik ve erime, iki başlangıç rengi için 1.800 rastgele oyun.
  Her adımda Zobrist hash'i baştan hesaplanıp karşılaştırıldı, `swapColors` iki kez
  uygulanınca aynı hash'e dönmeli, aynalanmış tahtadaki hamle sayısı tutmalı, çatlak ve
  kırık karo aynı anda olmamalı, oyun en fazla N² hamlede bitmeli. **Hata çıkmadı.**
- **Arama özellik testleri:** 300 rastgele pozisyonda alpha-beta'nın dört varyantı
  (sıralama, TT) ve iterative deepening, düz minimax ile aynı değeri vermeli. 40 oyun boyunca
  ortak TT ile her hamlede aynı kontrol yapıldı. Expectiminimax, budamasız tanımla (slayt 32)
  120 pozisyonda karşılaştırıldı. Seviyelerin `search()` çıktısı mavi için aynalanmış tahtada
  da yasal olmalı. **Bunların hepsi geçti.** Hata, bu testlerin dışındaki köşede çıktı (Hata 1).
- **Tarayıcı:** `npm run dev` + Playwright (Chromium). Her seviyeye karşı erime modunda tam
  oyun (Yavru'da geri alarak), Fok mavi / İmparator kırmızı arenası, oyun sürerken art arda
  yeniden başlatma ve menüye dönme, Eğitim Modu'nda klavye. Konsolda React uyarısı ya da hata
  görülmedi.

## Özet

| #   | Önem  | Alan              | Hata                                                                                 | Durum                             |
| --- | ----- | ----------------- | ------------------------------------------------------------------------------------ | --------------------------------- |
| 1   | Orta  | AI (erime, Yavru) | Rastgele seçim budanmış (sınır) değerleri "eşit iyi" sayıyor                         | Düzeltildi, test eklendi          |
| 2   | Düşük | UI (Fok)          | Arenada Fok tarafının hayaletleri fok değil penguen çiziliyor                        | Düzeltildi, test eklendi          |
| 3   | Düşük | Store (arena)     | Menüden açılan yeni arena eski skorla başlıyor                                       | Düzeltildi, test eklendi          |
| 4   | Düşük | Eğitim Modu       | Kısayollar odaklı kontrolle çakışıyor (çift adım, Space yanlış iş)                   | Düzeltildi, test eklendi          |
| 5   | Düşük | Store (undo)      | Geri Al, tahtada duran erimeyi `melts` listesinden siliyor                           | Düzeltildi, test eklendi          |
| 6   | Düşük | UI (undo)         | Geri alınacak hamle yokken Geri Al düğmesi etkin                                     | Düzeltildi, test eklendi          |
| 7   | Düşük | UI (undo)         | Geri Al'dan sonra Zihin Paneli geri alınmış hamlenin aramasını gösteriyor            | Düzeltildi, test eklendi          |
| 8   | Düşük | Store (tercih)    | localStorage'daki tercihler doğrulanmıyor, geçersiz seviye AI'ı kilitliyor           | Düzeltildi, test eklendi          |
| 9   | Düşük | UI (balon)        | "Cold Feet" balonu StrictMode'da iki kez sayılıyor, Geri Al'dan sonra tekrar çıkıyor | Düzeltildi (test yok, bkz. madde) |
| 10  | Düşük | AI (erime)        | "Kesin sonuç" bir eşikle tahmin ediliyor (WIN − 500); iç içe şansla yanlış olabilir  | Düzeltildi, test eklendi          |
| 11  | Düşük | Worker            | Worker'da bir hata oyunu sonsuza dek "düşünüyor"da bırakıyor                         | Düzeltildi, test eklendi          |

## Hatalar

### 1. Erime modunda Yavru, "eşit iyi" hamleler arasında daha kötü bir hamle seçebiliyor

- **Önem:** Orta. Kural hatası değil ama AI'ın tanımlanan davranışı bozuluyor.
- **Nerede:** `src/ai/search.ts:118–119` ve `src/ai/expectiminimax.ts:143`.
- **Ne oluyor:** Yavru (`randomTies: true`), kökün değerine **eşit** değerli kök hamleleri
  arasından rastgele seçer. Klasik modda bu değerler minimax'tan gelir, hepsi kesindir. Erime
  modunda ise Yavru expectiminimax + alpha-beta çalıştırır. Kökün ikinci, üçüncü… çocukları
  `α` penceresiyle aranır ve budanan bir çocuk yalnızca bir **üst sınır** (`v ≤ α`) döndürür.
  Bu sınır tam olarak `α`'ya, yani kökün değerine eşit çıkabilir. Gerçek değeri daha düşük
  olan hamle de böylece "en iyiler" listesine girer.
- **Yeniden üretme:** 96 rastgele erime pozisyonunda Yavru'nun seçtiği hamle budamasız
  tanımla puanlandı: 2 pozisyonda seçilen hamle en iyisinden kötüydü. Örnek: 6×6, hamle 9,
  en iyi değer 0, Yavru D1→D3'ü oynuyor (gerçek değeri −2, raporlanan 0).
- **Kök neden:** Rastgele seçim için kesin değer gerekir, alpha-beta yalnızca en iyi hamlenin
  değerini kesin verir.
- **Düzeltme:** `expectiminimax`'a `exactRoot` seçeneği eklendi. Açıkken kökün her çocuğu
  `(−∞, +∞)` penceresiyle aranır, böylece `rootChildren` kesin değerleri tutar. Alt
  ağaçlarda budama sürer. `search()` bu seçeneği `level.randomTies` ile açar (yalnız Yavru).
  Maliyet küçüktür: derinlik 2'de yalnız kökte budama kaybolur.
- **Test:** `tests/debug.test.ts`, "bug 1": `exactRoot` ile kök değerleri tanımla aynı olmalı
  ve 100 pozisyonda Yavru'nun hamlesi en iyi değeri vermeli. Bu test eski kodda kırılıyordu.

### 2. Arenada Fok tarafının hayalet dizileri penguen olarak çiziliyor

- **Önem:** Düşük (görsel). Kullanıcının bildirdiği "Fok seçince karakter fok olmadı"
  sorununun kalan parçası.
- **Nerede:** `src/ui/screens/GameScreen.tsx:305`, `src/ui/components/GhostReplay.tsx`.
- **Ne oluyor:** Arenada mavi = Fok, kırmızı = İmparator iken, İmparator hamle öncesi
  hayalet dizilerini oynatıyor. Bu dizilerde mavinin cevapları da var, ama hayaletler
  `penguin_ghost_blue` ile çiziliyor, `seal_ghost_blue` değil.
- **Yeniden üretme:** Playwright ile arena açıldı, tahtadaki `image` öğeleri toplandı:
  yalnızca `penguin_ghost_red.webp` ve `penguin_ghost_blue.webp` görüldü.
- **Kök neden:** `GhostReplay`, `GhostMoves`'a `species` aktarmıyordu. Ağaç önizlemesi
  (`GhostMoves` doğrudan) aktarıyordu.
- **Düzeltme:** `GhostReplay` bir `species` prop'u alıyor ve aşağı geçiriyor, `GameScreen`
  `species` haritasını veriyor. Düzeltmeden sonra aynı senaryoda `seal_ghost_blue.webp`
  görülüyor.
- **Test:** "bug 2": `GhostReplay` sunucu tarafında çizilip `seal_ghost_blue` aranıyor.

### 3. Menüden açılan yeni arena eski skorla başlıyor

- **Önem:** Düşük.
- **Nerede:** `src/state/gameStore.ts:193`.
- **Ne oluyor:** Arena 2:1 iken menüye dönüp mavinin seviyesini Yavru yapıp yeniden "İzle"
  denince skor 2:1'den devam ediyor, artık başka seviyeleri saydığı halde. Kodun yorumu
  "arena açıldığından beri" diyor.
- **Kök neden:** Skor yalnızca "önceki rakip de arenaydı" koşuluna bakıyordu. `toMenu()`
  rakibi değiştirmediği için menüden yeni arena da "devam" sayılıyordu.
- **Düzeltme:** Skor yalnızca oyun ekranından gelen `startGame` çağrısında (Sonraki oyun /
  Yeniden başla) korunur. Menüden gelen arena 0:0 başlar. `docs/OYUN_REHBERI.md` satırı da
  buna göre güncellendi.
- **Test:** "bug 3".

### 4. Eğitim Modu klavye kısayolları odaklı kontrolle çakışıyor

- **Önem:** Düşük.
- **Nerede:** `src/ui/screens/TrainingScreen.tsx:81–94`.
- **Ne oluyor:** Kısayollar `window` üzerinde dinleniyor ve olayın hedefine bakılmıyordu.
  - Kaydırıcı (scrubber) odaktayken → tuşu **iki adım** ilerletiyor: biri tarayıcının kendi
    range davranışı, biri kısayol. Playwright'ta "Adım 2" → "Adım 4" oldu.
  - "Adım" düğmesi odaktayken Space düğmeye basmak yerine **oynatmayı başlatıyor**
    (`preventDefault` düğmenin tıklamasını da yutuyor).
- **Düzeltme:** `src/ui/keys.ts` içindeki `controlOwnsKey()` yardımcısı eklendi: hedef
  `input`, `select` ya da `textarea` ise kısayol çalışmaz, Space bir düğmedeyse düğmeye
  bırakılır. Düzeltmeden sonra kaydırıcıda → tek adım ilerletiyor, Space "Adım"a basıyor.
- **Test:** "bug 4" (yardımcı fonksiyon).

### 5. Geri Al, tahtada duran erimeyi `melts` listesinden siliyor

- **Önem:** Düşük (durum tutarsızlığı).
- **Nerede:** `src/state/gameStore.ts:227`.
- **Ne oluyor:** `history[k]`, k. hamleden **ve** ondan sonraki erimeden sonraki durumdur
  (`resolveMelt` son durumu yerinde değiştirir). Geri Al `history[n−1]`'e döner ama
  `melts`'ten `ply < n−1` olanları tutuyordu. Hamle n−1'den sonraki erime tahtada kırık
  durduğu halde listeden siliniyordu. Örnek: 2. ve 4. hamleden sonra erime oldu, Geri Al ile
  hamle 2'ye dönüldü: tahtada 1 erime var, `melts` boş.
- **Düzeltme:** Filtre `ply <= n − 1` oldu.
- **Test:** "bug 5": geri almadan sonra `melts` = `[2]` ve her eriyen karo tahtada kırık.

### 6. Geri alınacak hamle yokken Geri Al düğmesi etkin

- **Önem:** Düşük.
- **Nerede:** `src/ui/screens/GameScreen.tsx:240`.
- **Ne oluyor:** İlk hamleyi AI yapınca (İlk hamle: AI) geçmişte 2 durum oluyor ve düğme
  etkinleşiyor, ama oyuncunun geri alacak hamlesi yok. Tıklamak hiçbir şey yapmıyor.
- **Düzeltme:** Geri dönülecek nokta `undoTarget(history)` ile store'da hesaplanıyor. Düğme
  bu 0 ise kapalı, `undo()` da aynı fonksiyonu kullanıyor.
- **Test:** "bug 6".

### 7. Geri Al'dan sonra Zihin Paneli geri alınmış aramayı gösteriyor

- **Önem:** Düşük.
- **Nerede:** `src/state/gameStore.ts:212–229`.
- **Ne oluyor:** Geri Al, `aiMoves`'u (Kim önde? çizgisi) kısaltıyordu ama `lastSearch` ve
  `lastSearchState`'i bırakıyordu. Panel geri alınmış hamlenin sayaçlarını, ağacını ve
  "Minimax ile karşılaştır" düğmesini gösteriyor, ağaçta gezinince tahtada artık olmayan
  pozisyon önizleniyordu.
- **Düzeltme:** Geri Al ikisini de `null` yapar. Panel bir sonraki AI hamlesine kadar
  "bekliyorum" durumundadır.
- **Test:** "bug 5" içinde.

### 8. localStorage tercihleri doğrulanmıyor

- **Önem:** Düşük (eski sürümden kalan ya da elle değiştirilmiş veri gerekir).
- **Nerede:** `src/state/gameStore.ts:63`.
- **Ne oluyor:** Kayıtlı JSON doğrudan varsayılanların üstüne yayılıyordu. Örneğin
  `{"blueLevel":"kral"}` ile arena açılınca worker `LEVELS["kral"].algorithm`'da hata
  fırlatıyor, sonuç mesajı hiç gelmiyor ve oyun sonsuza dek "düşünüyor" kalıyor.
  `{"size":12}` ise menüde olmayan 12×12'lik bir tahta açıyordu.
- **Düzeltme:** `sanitizePrefs()` her alanı tek tek doğrular (mod, `BOARD_SIZES`, `LEVELS`'ın
  kendi anahtarları, boolean'lar, hayalet hızı). Geçersiz değer varsayılana döner.
- **Test:** "bug 8".

### 9. "Cold Feet" balonu StrictMode'da çift sayılıyor, Geri Al'dan sonra tekrar çıkıyor

- **Önem:** Düşük.
- **Nerede:** `src/ui/screens/GameScreen.tsx:94–106`.
- **Ne oluyor:** Sayaç (`n`, oyun başına en çok 2 balon) effect'in içinde artırılıyordu.
  React StrictMode geliştirme modunda effect'i iki kez çalıştırdığı için bir düşüş iki kez
  sayılıyor ve ikinci balon hiç çıkmıyordu. Geri Al `aiMoves`'u kısaltınca effect yeniden
  çalışıyor ve eski bir düşüş için balon yine gösterilebiliyordu.
- **Düzeltme:** Karar, AI hamle listesi **uzadığında** bir kez verilir ve ref'te saklanır.
  Effect'in ikinci çalışması yalnızca aynı kararın zamanlayıcısını kurar.
- **Test:** Yok. Davranış React effect zamanlamasına bağlı ve projede DOM test ortamı yok.
  Elle kontrol edildi.

### 10. Expectiminimax "kesin sonucu" bir eşikten tahmin ediyor

- **Nerede:** `src/ai/expectiminimax.ts` (`expectiDeepening`), `src/ui/components/MindPanel.tsx`.
- **Ne oluyor:** |değer| > WIN − 500 olunca sonuç "kesin" sayılıyor, derinleşme duruyor ve
  Zihin Paneli "+∞" gösteriyordu. Ama değer bir ortalama: iç içe iki üç erime olayında bir
  kaybın olasılığı %1'in altına inebilir, o zaman %99 kazanç da eşiği geçer. 182 rastgele
  "eşik üstü" geç oyun pozisyonunda bu karışık durum hiç görülmedi; yani pratikte nadir, ama
  kural tanım olarak yanlıştı.
- **Düzeltme:** Değer ±WIN/2'yi geçince aynı derinlikte ikinci bir arama yapılıyor: şans
  düğümleri ortalama yerine kazanıyor görünen taraf için **en kötü** erimeyi alıyor
  (`chance: 'min' | 'max'`). O arama da kazanç (kayıp) diyorsa sonuç her erimede geçerlidir:
  `certain = true`, derinleşme durur, panel ±∞ gösterir. Değilse arama derinleşmeye devam eder
  ve panel "≈% kazanma ihtimali" gösterir. Kontrol yalnız karar anında çalışır, maliyeti küçük.
- **Test:** `tests/certain.test.ts`: `chance: min/max` düz tanıma eşit; 60 geç oyun
  pozisyonunda `certain`, "en kötü erimede de kazanıyor mu" tanımıyla birebir aynı; erken durma
  yalnız kesin sonuçta.

### 11. Worker'da bir hata oyunu sonsuza dek "düşünüyor"da bırakıyor

- **Nerede:** `src/ai/ai.worker.ts`, `src/state/aiClient.ts`, `src/state/gameStore.ts` (`runAI`).
- **Ne oluyor:** Aramada bir istisna olursa worker hiç cevap vermiyor, `requestSearch` sözü hiç
  sonuçlanmıyor ve AI sırası sonsuza dek "düşünüyor" kalıyordu. Sadece reddetmek de yetmezdi:
  aynı arama yeniden istenir ve yine çökerdi.
- **Düzeltme:** Worker aramayı `try/catch` içinde çalıştırıp `error` mesajı yollar; istemci
  ayrıca `onerror` / `onmessageerror` dinler. Üçü de `SearchFailed` ile reddeder ve worker'ı
  atar (sonraki istek temiz bir worker açar). `runAI` bu durumda aramayı tekrar istemez; ana
  thread'de küçük bir yedek arama (`src/ai/fallback.ts`: derinlik 2, E1; o da hata verirse ilk
  yasal hamle) ile bir hamle oynar ve konsola hatayı yazar. Oyun devam eder.
- **Test:** `tests/certain.test.ts`: yedek hamle her zaman yasal; başarısız bir arama hamle
  oynatıyor ve `thinking` kapanıyor. Ayrıca tarayıcıda gerçek worker'a geçersiz seviye verilerek
  denendi: `SearchFailed` geldi, yedek hamle oynandı.

## Doğrulanamayan şüpheler ve bilinen sınırlar (düzeltilmedi)

- **TT hash'i çatlak / `meltPending` bilgisini içermiyor.** Erime modunda TT kullanılmadığı
  için bugün hata değil. Erimeye TT eklenirse hash'e bu bilgi de eklenmeli.
- **Hash çakışması.** 52 bitlik Zobrist anahtarında çakışma bir TT girdisinin `bestMove`'unu
  yasa dışı yapabilir. Olasılığı ihmal edilebilir, testlerde görülmedi.
- **Eğitim Modu'nda pozisyon seçicisi.** Kapalı `select` odaktayken ←/→ tarayıcının kendi
  davranışıyla pozisyonu değiştirir. Bu tarayıcı davranışı, artık kısayolla çakışmıyor.

## Sonuç

- Tüm kontroller geçiyor: `npx tsc -b`, `npm run lint`,
  `npx prettier --check src tests docs README.md`, `npm test`, `npm run build`.
- Test sayısı **65 → 76**, açık kalan iki madde (10, 11) kapatılınca **80**. Yeni dosya `tests/debug.test.ts`: yukarıdaki regresyon testleri
  ve küçük bir fuzz paketi (motor değişmezleri, alpha-beta / ID = minimax, expectiminimax =
  tanım).

## İkinci tur: her modu tarayıcıda baştan sona oynama

Playwright ile 24 tam oyun oynandı: dört seviye × Klasik/Erime × ilk hamle Ben/AI (16 oyun),
iki kişilik (4) ve AI vs AI (4), 6×6–9×9 tahtalarda. Hamleler gerçek tıklamayla yapıldı ve her
hamlede ekrandaki hamle sayısı, işaretli karolar ve kırık karolar oyun durumuyla karşılaştırıldı.
Eğitim Modu'nda dört pozisyon, iki algoritma, iki derinlik ve sıralama açık/kapalı denendi.
Kural hatası, donma ya da konsol hatası **çıkmadı**. Bulunan ve düzeltilenler:

| #   | Önem  | Alan        | Hata                                                                                               | Test                         |
| --- | ----- | ----------- | -------------------------------------------------------------------------------------------------- | ---------------------------- |
| 12  | Orta  | AI vs AI    | Arama ağacı, MCTS listesi ve ısı haritası oyun sürerken görünmüyor (mavi hemen düşünmeye başlıyor) | Tarayıcıda denendi           |
| 13  | Orta  | Eğitim Modu | Budanan düğüm için "kesin değeri" deniyor, oysa bu yalnız bir sınır (en fazla / en az)             | `tests/training.test.ts`     |
| 14  | Orta  | Eğitim Modu | "Move ordering" tıklandıktan sonra →, ←, Home, End çalışmıyor                                      | `tests/debug.test.ts`        |
| 15  | Düşük | Eğitim Modu | Açıklama "en fazla −1 (β=+1)" gibi güncellenmemiş α/β yazıyor; "sonraki pozisyonuna" yazımı        | Elle okundu                  |
| 16  | Düşük | Eğitim Modu | "Kötü sıralama" açıklaması yalnız derinlik 2'de doğru                                              | Metin                        |
| 17  | Düşük | AI vs AI    | İki taraf aynı seviyedeyken kimin kazandığı anlaşılmıyor; artık renk yazıyor                       | Tarayıcıda denendi           |
| 18  | Düşük | Pencereler  | Tab tuşu odağı pencerenin arkasındaki sayfaya kaçırıyor                                            | Tarayıcıda denendi           |
| 19  | Düşük | Metin       | Puan "-0.5" yazılıyor (ağaçta "−0,5"); büyük harfte "PENGUİN"                                      | `tests/debug.test.ts` (puan) |
