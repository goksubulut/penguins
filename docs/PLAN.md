# Penguin Meltdown — Tasarım ve Geliştirme Planı

Nov 29, 2026 · @Goksu Bulut

## 1. Özet

Penguin Meltdown (çalışma adı: Eriyen Buz), iki penguenin eriyen bir buz tabakası üzerinde birbirini hapsetmeye çalıştığı, sıra tabanlı ve tarayıcıda oynanan bir oyun. AI rakibin ana algoritması **alpha-beta pruning** (SENG 465, Adversarial Search slaytları 10–22). Projenin farkı, AI'ın düşüncesini görünür yapan üç "wow" katmanı ve slayt 11'deki alpha-beta örneğini adım adım oynatan bir **Eğitim Modu**.

**Hedefler**

- Oynanabilir, eğlenceli, GUI'li bir oyun (hocanın "GUI ile daha yüksek puan" maddesi).
- Dersteki algoritmaların slaytlarla birebir eşleşen, temiz bir uygulaması.
- Sunumda canlı gösterilebilecek: aynı pozisyonda minimax ve alpha-beta karşılaştırması, adım adım budama.

**Kapsam dışı:** Online çok oyunculu mod, hesap sistemi, mobil sürüm, ses ve müzik. Bu bir ders ödevi: oyun yalnızca masaüstü tarayıcıda oynanır.

**Teslim:** GitHub reposu ([github.com/goksubulut/penguins](https://github.com/goksubulut/penguins)) + GitHub Pages'te yayınlanmış oynanabilir sürüm + rapor ve sunum.

**Oyunun adı:** Penguin Meltdown. İngilizce bir kelime oyunu: hem buzun erimesi (melt) hem de köşeye sıkışan penguenin "krize girmesi" (meltdown). Ad ileride değişebilir; kodda tek bir yerde tutulur (Bölüm 11).

## 2. Oyun kuralları

Kuralların tamamı bu bölümde; kod ve tasarım buradaki tanımlara uymalı.

1. **Tahta:** N×N buz karosu. Normal oyunda N = 7, Eğitim Modunda N = 4. Koordinatlar (satır, sütun), 0'dan başlar.
2. **Başlangıç:** Mavi penguen (0, 0), kırmızı penguen (N−1, N−1). Bütün karolar sağlam.
3. **Kim başlar:** Menüden seçilir (varsayılan: oyuncu başlar). Oyuncu her zaman mavi, AI her zaman kırmızı.
4. **Hamle:** Sırası gelen penguen 8 yönden birinde (yatay, dikey, çapraz) **düz bir çizgide 1 veya daha fazla karo kayar**, satrançtaki vezir gibi. Kayma uzunluğunu oyuncu seçer (yani hedef karoyu seçer).
5. **Engeller:** Kayarken kırık karonun, diğer penguenin ya da tahta kenarının üzerinden geçilemez. Bunlardan birine gelince o yöndeki kayma biter.
6. **Çatlama:** Hamle bittikten sonra penguenin **başladığı karo kırılır** ve oyun sonuna kadar delik olarak kalır. Arada üzerinden geçilen karolar kırılmaz.
7. **Pas yok:** Hamlesi olan oyuncu hamle yapmak zorundadır.
8. **Bitiş:** Sırası gelen penguenin hiç yasal hamlesi yoksa o penguen suya düşer ve **kaybeder**. Beraberlik yoktur (her hamlede bir karo kırıldığı için oyun en fazla N² − 2 hamlede biter).

**Kaydırma örneği:** Penguen (3, 3)'te ve sağında (3, 5) kırıksa, sağa doğru sadece (3, 4)'e kayabilir. Sol yukarı çaprazda engel yoksa (2, 2), (1, 1) ve (0, 0)'ın hepsi yasal hedeflerdir.

**Açık soru:** İleride "ilk hamlede penguenini istediğin karoya koy" gibi bir başlangıç varyantı eklenebilir; şimdilik kapsam dışı.

## 3. Ekranlar ve kullanıcı akışı

Oyunda dört ekran var: Ana Menü → Oyun → Bitiş, ve menüden ayrıca açılan Eğitim Modu.

### 3.1 Ana Menü

- Oyun logosu ("Penguin Meltdown") ve arka planda hafif hareket eden buz/deniz sahnesi.
- **Seviye seçimi** (3 kart): 🐣 Yavru, 🐧 Penguen, 👑 İmparator. Her kartta seviyenin adı, küçük bir penguen ikonu ve kullanılan algoritma tek satırda yazar (örn. "Alpha-beta, 4 hamle derinlik").
- **Kim başlasın:** Ben / AI / Rastgele.
- Butonlar: **Oyna**, **Eğitim Modu**, **Nasıl Oynanır**, ses aç/kapa.
- "Nasıl Oynanır" bir modal: 3 kısa adım, her biri bir görsel + bir cümle (kay, karo kırılır, hamlesi kalmayan kaybeder).

### 3.2 Oyun Ekranı

Yerleşim (masaüstü): solda tahta, sağda katlanabilir **AI Zihin Paneli**, üstte üst bar.

- **Üst bar:** sıra göstergesi ("Senin sıran" / "AI düşünüyor…"), hamle sayısı, seviye rozeti, butonlar: Geri Al (sadece Yavru seviyesinde), Yeniden Başla, Menü, Zihin Paneli aç/kapa, Hayalet Penguenler aç/kapa.
- **Tahta:** 7×7 karo. Oyuncunun sırasında yasal hedef karolar hafif parlar; fare bir hedefin üzerine gelince o yöndeki kayma yolu çizgiyle gösterilir. Tıklayınca penguen kayar, başlangıç karosu çatlayıp batar.
- **AI sırası:** "AI düşünüyor…" göstergesi, kırmızı penguen düşünme animasyonunda. Hayalet Penguenler açıksa tahtada hayalet hamleler oynanır (Bölüm 8). AI en az 400 ms düşünüyormuş gibi görünür (çok hızlı hamle yapay hissettirir).
- **AI Zihin Paneli:** Katman 1 sayaçları + Katman 2 üst ağaç (Bölüm 8). Ayrıca opsiyonel "Bölge haritası" anahtarı.

### 3.3 Bitiş Ekranı (oyunun üstüne açılan modal)

- Kaybeden penguenin suya düşme animasyonu bitince açılır.
- Başlık: "Kazandın!" ya da "Suya düştün!" + kazanan penguen illustrasyonu.
- İstatistikler: toplam hamle, AI'ın toplam düşündüğü durum sayısı, toplam budanan dal, ulaştığı en derin seviye.
- Butonlar: Tekrar Oyna, Seviye Değiştir (menü).

### 3.4 Eğitim Modu Ekranı

- Solda 4×4 tahta, sağda geniş **ağaç alanı** (ekranın yarısından fazlası), altta kontrol çubuğu.
- Kontroller: Derinlik (2 / 3), Algoritma (Minimax / Alpha-beta), ◀ Geri, ▶ Adım, ⏩ Oynat (hız ayarıyla), Başa Sar, Hazır Pozisyon seçici.
- Ağacın altında o adımı anlatan tek cümlelik açıklama kutusu (örn. "B'nin ilk çocuğu 2 geldi. B en fazla 2 olabilir, ama MAX'ın elinde zaten 3 var. Kalan çocuklar budandı.").
- Tahtada, ağaçta seçili/işlenen düğümün pozisyonu gösterilir.

### 3.5 Akış

1. Ana Menü → seviye ve başlayan seçilir → Oyna.
2. Oyun Ekranı'nda sırayla hamleler.
3. Biri hamlesiz kalınca düşme animasyonu → Bitiş modalı.
4. Tekrar Oyna (aynı ayarlar) ya da Menü.
5. Ana Menü → Eğitim Modu → istediği zaman Menü'ye döner.

## 4. Tasarım varlık listesi (sen tasarlayacaksın)

Toplam 7 grup var; "Zorunlu" olanlar ilk oynanabilir sürüm için yeterli, "İyi olur" olanlar cila. Sen tasarlarken coding agent bunların yerine basit şekiller (placeholder) kullanır; dosyayı doğru isimle doğru klasöre koyman, oyunda görünmesi için yeterli.

Tasarımcı her dosyayı bu bölümdeki ad ve boyutla teslim eder. Her dosyanın yanında aynı klasörde büyük bir kaynağı da olabilir (`penguin_blue_idle@master.png` gibi); kod `@master` dosyalarını kullanmaz ve derlemeye dahil etmez.

### 4.1 Genel kurallar

- **Görünüm açısı:** Tahta **tam üstten** (top-down) görünür. Penguenler ise karonun üzerinde duran **önden görünümlü "çıkartma" (sticker) tarzı** karakterlerdir. Bu karışım çizmesi en kolay ve en okunaklı olanıdır.
- **Format:** Karakter, ikon ve UI için **SVG** tercih edilir (her boyutta keskin). Raster çalışırsan **PNG, şeffaf arka plan, @2x** (aşağıdaki boyutların iki katı). Arka planlar **PNG veya WebP**.
- **Animasyon yaklaşımı:** Hareketlerin çoğunu kod yapar (kayma, zıplama, sallanma, büyüyüp küçülme). Senden çoğunlukla **tek kare pozlar** isteniyor. Sadece çatlama ve su sıçraması **kare kare (frame)** çizilir.
- **Kare dizisi (sprite strip):** Aynı boyutta kareleri **yatay tek bir PNG şeridine** diz (örn. 3 kare × 96 px = 288×96). Ya da ayrı dosyalar: `tile_crack_1.png`, `_2`, `_3`.
- **Pivot:** Penguen çizimlerinde ayağın bastığı nokta tuvalin **alt ortasında** olsun, üstte ve yanlarda 8 px boşluk bırak.
- **Renk körlüğü:** İki penguen sadece renkle ayrılmasın; **aksesuarla da** ayrılsın (örn. mavide atkı, kırmızıda bere).
- **Dosya adları:** küçük harf, Türkçe karakter yok, alt çizgi: `penguin_blue_idle.svg`.

### 4.2 Karakterler — penguenler (Zorunlu)

Temel tuval: **128×128 px** (oyunda 1 karonun üzerine sığacak boyda gösterilir). Her poz **mavi** ve **kırmızı** için ayrı çizilir (ya da aynı çizimin renk varyantı).

**İki penguen:** Mavi penguen (oyuncu) mavi-beyaz çizgili örgü atkı takar (#C4D8F9 ve #1A0A76). Kırmızı penguen (AI) ponponlu örgü bere takar (#FFBDC5 ve #670626). Gövde, yüz ve renkler ikisinde de aynıdır; tasarım tarzı elle boyanmış guaj (çocuk kitabı illustrasyonu).

| Dosya | Poz | Ne zaman görünür | Not | Öncelik |
| --- | --- | --- | --- | --- |
| `penguin_{blue,red}_idle` | Ayakta duruş | Sırası olmayan ya da bekleyen penguen | Kod hafif nefes alma (büyüyüp küçülme) ekler | Zorunlu |
| `penguin_{blue,red}_ready` | Kanatlar hafif açık, hazır | Oyuncunun sırası geldiğinde | "Ben hazırım" enerjisi | Zorunlu |
| `penguin_{blue,red}_slide` | Karnın üzerinde kayma (yandan) | Kayma animasyonu sırasında | Sağa bakar; kod sola giderken aynalar. Dikey/çapraz kaymalarda da bu poz kullanılır | Zorunlu |
| `penguin_red_think` | Kanadı çenesinde, düşünen | AI düşünürken | Sadece kırmızı (AI) için | Zorunlu |
| `penguin_{blue,red}_win` | Kollar havada, sevinç | Kazanan penguen, bitiş ekranı | Kod zıplatır | Zorunlu |
| `penguin_{blue,red}_panic` | Gözler kocaman, dengesini kaybetmiş | Hamlesi kalmadığında, düşmeden hemen önce | Kod sallayıp aşağı kaydırır | Zorunlu |
| `penguin_ghost_blue` | Atkılı penguenin soluk mavi silueti | Hayalet Penguenler katmanında oyuncunun olası hamleleri | Dosyada tam opak; kod %40 opaklıkla çizer | Zorunlu |
| `penguin_ghost_red` | Bereli penguenin soluk pembe silueti | Hayalet Penguenler katmanında AI'ın olası hamleleri | Dosyada tam opak; kod %40 opaklıkla çizer | Zorunlu |
| `penguin_{blue,red}_blink` | Idle ile aynı, gözler kapalı | Ara sıra göz kırpma (\~150 ms) | Idle ile piksel piksel aynı kadraj | İyi olur |
| `penguin_red_smug` | Kendinden emin sırıtma | AI kendini çok önde gördüğünde (puan ≥ +10) | Komik detay | İyi olur |

### 4.3 Karolar ve tahta (Zorunlu)

Karo boyutu: **96×96 px** (kare). Tahta = 7×7 karo + kenarlık.

| Dosya | Ne | Kare | Not | Öncelik |
| --- | --- | --- | --- | --- |
| `tile_ice_1`, `_2`, `_3` | Sağlam buz karosu, 3 küçük varyasyon | 1 | Tekrarı kırmak için; kod rastgele dağıtır | Zorunlu (en az 1) |
| `tile_crack` | Çatlama: kıl çatlak → büyük çatlak → parçalara ayrılma | 3–4 | Toplam \~300 ms oynar | Zorunlu |
| `tile_hole` | Kırılmış karo: altında koyu su, kenarlarda küçük buz kırıkları | 1 | Oyun boyunca kalır | Zorunlu |
| `tile_target` | Yasal hedef işareti (üst katman, şeffaf) | 1 | Yumuşak parlayan halka ya da nokta. Kod nabız gibi attırır (pulse) | Zorunlu |
| `path_dot` | Kayma yolu üzerindeki küçük nokta / ayak izi | 1 | 24×24 px | Zorunlu |
| `board_frame` | Tahtanın etrafındaki buz kenarı (tahtanın bir buz kütlesi olduğu hissi) | 1 | 9-slice tasarla: 4 köşe + 4 kenar + orta, köşe 48 px | İyi olur |
| `fx_splash` | Su sıçraması (kaybeden penguen düşerken) | 4–6 | 192×192 px kare | Zorunlu |
| `fx_ice_chips` | Uçuşan küçük buz parçacıkları (çatlarken) | 1 | 3–4 farklı küçük parça, tek dosyada; kod saçar | İyi olur |

**Bölge haritası renkleri** kodla çizilir (karo üzerine yarı saydam mavi/kırmızı/gri); senden sadece Bölüm 4.7'deki renk kodları gerekiyor.

### 4.4 Arka planlar

| Dosya | Ne | Boyut | Not | Öncelik |
| --- | --- | --- | --- | --- |
| `bg_game` | Oyun sahnesi: deniz, gökyüzü, uzakta buzdağları | 1920×1080 | Tahta ortada duracağı için **ortası sade** olsun; detaylar kenarlarda. Farklı ekran oranları için kenarlarda 10% güvenli pay | Zorunlu |
| `bg_menu` | Menü sahnesi (bg\_game'in daha geniş/görkemli hali olabilir) | 1920×1080 | Sol ya da ortada logo ve kartlar için alan | Zorunlu |
| `bg_layer_far`, `bg_layer_near` | Paralaks katmanları (uzak buzdağları, yakın dalga) | 1920×1080, şeffaf | Kod yavaşça kaydırır | İyi olur |
| `fx_snowflake` | Kar tanesi | 16×16 | Kod yüzlercesini yağdırır | İyi olur |
| `bg_aurora` | Kutup ışıkları katmanı | 1920×540, şeffaf | Menü için etkileyici bir detay | İyi olur |

### 4.5 Arayüz (UI)

| Dosya | Ne | Durumlar | Öncelik |
| --- | --- | --- | --- |
| `logo` | "Penguin Meltdown" yazı logosu + köşesinden bakan mavi penguen | — | Zorunlu |
| `card_level_{yavru,penguen,imparator}` | Seviye kartı illustrasyonları: tüylü yavru, aksesuarsız penguen, taçlı imparator. Kart çerçevesi ve yazısı kodla | normal, seçili (seçili hali kod çizer) | Zorunlu |
| `badge_turn_{player,ai}` | Yuvarlak avatar rozeti: atkılı / bereli penguen portresi. Yanındaki metni kod yazar | — | Zorunlu |
| `howto_1`, `_2`, `_3` | Nasıl Oynanır adım görselleri: kayma, çatlama, hapsolma | — | Zorunlu |
| `title_win` | Yazısız kutlama şeridi ("Kazandın!" yazısını kod üstüne yazar) | — | İyi olur |
| `title_lose` | Komik kaybetme sahnesi: delikten sadece mavi penguenin ayakları çıkıyor | — | İyi olur |
| `panel_frame` | AI Zihin Paneli kutusu (9-slice, köşeler 96 px) | — | İyi olur (kod düz kutu yapabilir) |
| `modal_frame` | Bitiş ve Nasıl Oynanır modal kutusu (9-slice, köşeler 96 px) | — | İyi olur |
| `btn_texture` | Butonlara %8–15 bindirilen, kesintisiz tekrarlanan guaj dokusu (512×512) | — | İyi olur |

Butonlar kodla çizilir: ana buton dolgu `team-blue`, yazı beyaz, 56 px yükseklik, 18 px köşe; ikincil buton beyaz %85 dolgu, 2 px `team-blue-light` kenar, `team-blue` yazı, 48 px yükseklik. Hover'da hafif yukarı kalkma, basılıyken hafif inme, pasifken %40 opaklık.

### 4.6 İkonlar (Zorunlu)

**24×24 px, tek renk, SVG**, çizgi kalınlığı hepsinde aynı (örn. 2 px). Kod rengini değiştirebilsin diye tek renkli olmalı.

- Oyun: `icon_undo`, `icon_restart`, `icon_home` (iglo şeklinde), `icon_help`
- Katmanlar: `icon_brain` (Zihin Paneli), `icon_ghost` (Hayalet Penguenler), `icon_map` (Bölge haritası)
- Eğitim Modu: `icon_play`, `icon_pause`, `icon_step`, `icon_step_back`, `icon_fast_forward`, `icon_rewind`
- Ağaç ve sayaçlar: `icon_scissors` (budama), `icon_node` (düğüm sayısı), `icon_depth` (derinlik), `icon_clock` (süre)

İkonlar `viewBox="0 0 24 24"` olan, dolgusu `currentColor` olan SVG dosyalarıdır; kod rengi CSS ile verir.

### 4.7 Renk ve yazı tipi sistemi (Zorunlu)

Kod tüm renkleri bu listeden okur. Değerler kesindir; tasarımcı aynılarını public/assets/theme.json dosyasında teslim eder.

| Token | Kullanım | Değer |
| --- | --- | --- |
| `team-blue` | Oyuncu: ana butonlar, mavi bölge kenarı, MIN düğümleri, oyuncu oku | #1A0A76 |
| `team-blue-light` | Mavi bölge dolgusu (yarı saydam), rozet zemini, ikincil buton kenarı | #C4D8F9 |
| `team-red` | AI: kırmızı bölge kenarı, MAX düğümleri, AI oku | #670626 |
| `team-red-light` | Kırmızı bölge dolgusu (yarı saydam), rozet zemini | #FFBDC5 |
| `accent` | Hedef halkası, aktif düğüm, seçili kart | #F5C66B |
| `best-path` | AI'ın seçtiği yol | #3E9C7E |
| `pruned` | Budanan dallar | #9AA5B1 |
| `ice-100` / `ice-300` | Buz tonları | #F3FAFD / #B9DCEC |
| `sea-700` / `sea-900` | Deniz, delikler | #1D5C85 / #0B2E45 |
| `text-900` / `text-500` | Ana yazı / ikincil yazı | #1B1E3C / #5E6A86 |
| `panel-bg` | Panel zemini (görsel yoksa) | rgba(247, 251, 253, 0.9) |

`team-blue` ve `team-red` ikisi de koyu olduğu için kod bunları her zaman şekille birlikte kullanır: MAX △ / MIN ▽, AI oku düz / oyuncu oku kesikli.

**Yazı tipleri:** 2 tane, ikisi de ücretsiz ve **Türkçe karakter (ç, ğ, ı, İ, ö, ş, ü) destekli** olmalı.

- Başlıklar: **Fraunces** (yumuşak, karakterli serif; italik varyantı menüde kullanılır). *Güncelleme: başlangıçta Fredoka seçilmişti; Fredoka'da Ş/Ğ gibi Türkçe harflerin bazı biçimleri olmadığı için tarayıcı yedek fonta geçiyordu, bu yüzden değiştirildi.*
- Butonlar: **Nunito** (ExtraBold).
- Panel, sayaçlar ve açıklamalar: **Nunito** (Regular/Bold). Sayaçlarda `font-variant-numeric: tabular-nums` kullanılır, böylece rakamlar değişirken zıplamaz.

### 4.8 Arama ağacı görsel dili (Zorunlu)

Ağaç kodla çizilir; senden şekil ve renk kuralları isteniyor. AIMA'nın (ders kitabı) gösterimine sadık kalınırsa hoca hemen tanır.

| Eleman | Önerilen görünüm |
| --- | --- |
| MAX düğümü (AI'ın sırası) | Yukarı bakan üçgen △, `team-red` kenar |
| MIN düğümü (oyuncunun sırası) | Aşağı bakan üçgen ▽, `team-blue` kenar |
| Yaprak / cutoff düğümü | Kare, içinde puan |
| Şu an işlenen düğüm | `accent` renkli kalın kenar + hafif parlama |
| Budanmış dal | `pruned` gri, kesikli çizgi, dal üzerinde makas ikonu |
| Seçilen yol | `best-path` yeşil kalın çizgi |
| α / β etiketi | Düğümün altında küçük rozet: "α=3 β=∞" |

### 4.9 Ses

Oyunda **ses ve müzik yok**. Ses dosyası, ses kütüphanesi, ses aç/kapa ayarı ya da ses kodu eklenmez.

### 4.10 Teslim klasörü

Tasarımları repoda şu yapıya koy; dosya adı tablodakiyle aynıysa kod otomatik kullanır:

```
public/assets/
  characters/   penguin_*.png
  tiles/        tile_*, path_dot, board_frame
  fx/           fx_*
  backgrounds/  bg_*
  ui/           logo, card_level_*, badge_*, howto_*, title_*, panel_frame, modal_frame, btn_texture
  icons/        icon_*.svg
  theme.json    renk tokenları ve yazı tipi adları (Bölüm 4.7)
```

**Önerilen tasarım sırası:** penguen idle + slide (iki renk) → karolar (buz, çatlama, delik, hedef) → `bg_game` → ikonlar → renk ve yazı tipi → kalan pozlar → menü ve kartlar → efektler.

## 5. Teknik mimari

Oyun, tek sayfalık bir web uygulaması olarak yazılır ve GitHub Pages'te yayınlanır. Böylece hoca ve sınıf sadece bir linke tıklayarak oynayabilir.

### 5.1 Teknolojiler

| Katman | Seçim | Neden |
| --- | --- | --- |
| Dil | TypeScript | Oyun durumu ve AI için tip güvenliği |
| Derleme | Vite | Hızlı geliştirme sunucusu, kolay GitHub Pages çıktısı |
| Arayüz | React | Ekranlar, paneller ve ağaç bileşenleri için |
| Animasyon | Framer Motion + CSS | Kayma, çatlama, zıplama, ağaç geçişleri |
| Tahta ve ağaç çizimi | SVG (React içinde) | 49 karo ve en fazla \~150 görünen ağaç düğümü için yeterli ve kolay |
| Durum yönetimi | Zustand (ya da `useReducer`) | Basit, tek bir oyun deposu |
| AI çalıştırma | Web Worker | AI düşünürken arayüz donmaz, animasyonlar akıcı kalır |
| Test | Vitest | Motor ve AI için birim testleri |
| Kalite | ESLint + Prettier | Tutarlı kod |
| Yayın | GitHub Actions → GitHub Pages | Her `main` push'unda otomatik yayın |

### 5.2 Temel ilkeler

- **Motor ve AI saf TypeScript'tir, React bilmez.** `engine/` ve `ai/` klasörleri arayüzden bağımsızdır; test edilmesi ve raporda anlatılması kolaydır.
- **Durum değişmezdir (immutable).** `RESULT(s, a)` her zaman yeni bir durum döner; arama ağacı bu sayede güvenle kurulur. (Performans için AI içinde make/unmake kullanılabilir; dışarıya yine de saf fonksiyon görünür.)
- **AI kayıt tutar ama görselleştirme yapmaz.** Arama sırasında olayları bir **trace** listesine yazar (Bölüm 7.8). Wow katmanları ve Eğitim Modu bu listeyi okur.
- **Deterministik:** Aynı pozisyon + aynı ayarlar = aynı hamle. Eşit puanlı hamlelerde sabit bir sıralama kullanılır (rastgelelik sadece Yavru seviyesinde ve tohumlu/seeded).
- **Varlıklar bir manifest üzerinden yüklenir.** Dosya yoksa placeholder çizilir; tasarımlar geldikçe kod değişmeden görünüm güncellenir.

### 5.3 Klasör yapısı

```
penguins/
  public/assets/          tasarımlar (Bölüm 4.10)
  src/
    engine/               oyun kuralları (saf TS)
      types.ts            Coord, GameState, Move, Player
      board.ts            tahta oluşturma, kopyalama
      moves.ts            ACTIONS: yasal hamle üretimi
      rules.ts            RESULT, IS-TERMINAL, UTILITY, TO-MOVE
      hash.ts             Zobrist hash (transposition table için)
    ai/                   arama algoritmaları (saf TS)
      evaluate.ts         heuristic evaluation function'lar
      minimax.ts          düz minimax (depth-limited)
      alphabeta.ts        alpha-beta
      iterative.ts        iterative deepening + zaman limiti
      ordering.ts         move ordering
      transposition.ts    transposition table
      territory.ts        BFS bölge hesabı (bölge haritası + opsiyonel eval)
      trace.ts            arama olay kaydı (trace)
      levels.ts           Yavru / Penguen / İmparator ayarları
      ai.worker.ts        Web Worker giriş noktası
    training/             Eğitim Modu
      positions.ts        hazır 4×4 pozisyonlar
      replay.ts           trace'i adım adım oynatan kontrolcü
      explain.ts          her adım için Türkçe açıklama cümlesi
      treeLayout.ts       ağacı ekrana yerleştirme
    state/
      gameStore.ts        oyun deposu (ekran, ayarlar, geçmiş)
    ui/
      screens/            MenuScreen, GameScreen, TrainingScreen
      components/         Board, Tile, Penguin, MindPanel, TreeView,
                          GhostLayer, TerritoryLayer, Counters,
                          LevelCard, Modal, IconButton
      assets/manifest.ts  varlık listesi + placeholder'lar
      theme.ts            renk ve yazı tipi tokenları
    main.tsx
  tests/                  engine ve ai testleri
  docs/                   bu plan, rapor notları, ekran görüntüleri
  .github/workflows/deploy.yml
  README.md
```

### 5.4 Arayüz ile AI arasındaki mesajlar (Web Worker)

| Yön | Mesaj | İçerik |
| --- | --- | --- |
| UI → AI | `search` | durum, seviye ayarları, `recordTrace` (true/false), trace limiti |
| AI → UI | `progress` | o ana kadarki derinlik, düğüm sayısı, budama sayısı, en iyi hamle (iterative deepening'in her turunda) |
| AI → UI | `result` | seçilen hamle, puan, istatistikler, kök üst ağacı, hayalet dizileri, (istenirse) tam trace |
| UI → AI | `cancel` | Yeniden Başla / Menü'ye dönülünce aramayı durdur |

## 6. Oyun motoru spesifikasyonu

Motor, slayt 4'teki oyun tanımının birebir kod karşılığıdır; fonksiyon adları da slayttaki adları izler.

### 6.1 Veri yapıları

- `Player`: `'blue' | 'red'` (blue = oyuncu, red = AI).
- `Coord`: `{ r: number, c: number }`.
- `GameState`:
  - `size`: tahta kenarı (7 ya da 4)
  - `broken`: kırık karolar (`Uint8Array(size*size)`, 1 = kırık)
  - `pos`: `{ blue: Coord, red: Coord }`
  - `toMove`: `Player`
  - `ply`: şu ana kadar yapılan hamle sayısı
  - `hash`: Zobrist hash (kırık karolar + iki konum + sıradaki oyuncu)
- `Move`: `{ from: Coord, to: Coord, dir: 0..7, dist: number }`.

### 6.2 Fonksiyonlar (slayt 4 ile aynı isimlerle)

| Fonksiyon | Slayt 4 karşılığı | Davranış |
| --- | --- | --- |
| `initialState(size, firstPlayer)` | S0 | Penguenler köşelerde, kırık karo yok |
| `toMove(s)` | TO-MOVE(s) | `s.toMove` |
| `actions(s)` | ACTIONS(s) | 8 yönde, engele kadar her karo bir hamle. Sıralama sabit: yön 0..7, mesafe 1..n |
| `result(s, a)` | RESULT(s, a) | Yeni durum: penguen `to`'ya, `from` kırılır, sıra değişir, hash güncellenir |
| `isTerminal(s)` | IS-TERMINAL(s) | `actions(s)` boşsa true |
| `utility(s, p)` | UTILITY(s, p) | Terminalde sırası gelen kaybeder: kazanan için `+WIN`, kaybeden için `−WIN` (WIN = 10.000) |
| `mobility(s, p)` | (eval için yardımcı) | p'nin yasal hedef karo sayısı (sıra kimde olursa olsun) |

**Daha erken kazanma tercihi:** Terminal puanı `WIN − ply` olarak verilir. Böylece AI kazanırken en kısa yolu, kaybederken en uzun direnişi seçer.

### 6.3 Hamle geçmişi ve geri alma

- Oyun deposu durumların listesini tutar. Geri Al (sadece Yavru seviyesinde) son iki durumu (oyuncu + AI hamlesi) siler.
- Her hamle küçük bir kayıt olarak saklanır (`B3 → B6` gibi). Bitiş ekranı ve rapor ekran görüntüleri için kullanılabilir.

### 6.4 Koordinat gösterimi

Arayüz karoları satranç gibi adlandırabilir: sütunlar A–G, satırlar 1–7 (örn. "A1 → D4"). Bu adlar ağaç düğümlerinde ve Eğitim Modu açıklamalarında kullanılır.

## 7. AI spesifikasyonu

AI'ın ana algoritması alpha-beta'dır; diğer parçalar slaytlardaki sırayla onun üzerine eklenir. Her parça ayrı açılıp kapatılabilir olmalı, çünkü seviyeler ve karşılaştırmalar bunu kullanır.

### 7.1 Bakış açısı

- **MAX = AI (kırmızı), MIN = oyuncu (mavi).** Tüm puanlar kırmızının gözünden verilir: pozitif = AI önde.
- Arama her zaman kırmızının sırasındaki kökten başlar.

### 7.2 Minimax (slayt 6–8)

- Depth-limited minimax: `IS-CUTOFF(s, d)` = `isTerminal(s)` ya da `d ≥ derinlikLimiti`.
- Cutoff'ta `evaluate(s)`, terminalde `utility(s)` döner.
- Sadece Yavru seviyesinde ve karşılaştırma/Eğitim modunda kullanılır. Alpha-beta ile **aynı hamleyi bulmalıdır** (test edilir).

### 7.3 Alpha-beta (slayt 10–13)

- Slayt 13'teki tanım: **α = MAX için "en az"**, **β = MIN için "en fazla"**. Kökte α = −∞, β = +∞.
- MAX düğümünde `v ≥ β` olunca, MIN düğümünde `v ≤ α` olunca kalan çocuklar budanır.
- **Sayaçlar:** ziyaret edilen düğüm sayısı, budama olayı sayısı ve **budanan (hiç üretilmeyen) çocuk sayısı** ayrı ayrı tutulur.

### 7.4 Evaluation function'lar (slayt 17–21)

Tümü "kırmızının gözünden" puan verir. `my` = kırmızının hareket alanı, `opp` = mavinin hareket alanı.

| Ad | Formül | Kullanım |
| --- | --- | --- |
| E1 Hareket farkı | `my − opp` | Varsayılan, en kolay anlatılan |
| E2 Temkinli | `2·my − opp` | Kişilik varyantı (opsiyonel) |
| E3 Saldırgan | `my − 2·opp` | Kişilik varyantı (opsiyonel) |
| E4 Ağırlıklı doğrusal | `w1·(my − opp) + w2·(bölge_my − bölge_opp)` | İmparator seviyesi |

- **E4**, slayt 19'daki **weighted linear function**'ın birebir örneğidir. Başlangıç ağırlıkları: `w1 = 1`, `w2 = 0.5`; AI'ın kendine karşı oynamasıyla ayarlanır ve seçilen değerler rapora yazılır.
- **bölge** = bir oyuncunun rakibinden **daha önce** ulaşabildiği karo sayısı. İki oyuncudan da birer **BFS** yapılır (Searching slaytlarındaki BFS), mesafeler karşılaştırılır. Aynı hesap Bölge haritası görselinde de kullanılır. (BFS'te bir adım = bir kayma hamlesi.)
- Eval her zaman terminal puandan (`WIN = 10.000`) çok küçük kalır.

### 7.5 Iterative deepening ve zaman limiti (slayt 22)

- Derinlik 1, 2, 3… diye artan aramalar. Her tur bitince `progress` mesajı gönderilir.
- Zaman dolunca mevcut tur yarıda kesilir ve **en son tamamlanan turun** hamlesi oynanır. Zaman kontrolü her 64 düğümde bir yapılır (ilk sürümde 1.024'tü; E4 ile bir düğüm ~60 µs sürdüğü için süre 60–80 ms aşılıyordu).
- Bir önceki turun en iyi hamlesi, sonraki turda ilk denenir (slayt 22'deki "evaluations to improve move ordering").
- Kazanma ya da kaybetme kesinleşmişse (puan = ±WIN civarı) derinleştirme erken durur.

### 7.6 Move ordering (slayt 14–15)

Hamleler şu sırayla denenir:

1. Transposition table'daki en iyi hamle (varsa).
2. Önceki iterative deepening turunun en iyi hamlesi (kökte).
3. Geri kalanlar: hamleden sonra **rakibin hareket alanını en çok azaltan** önce (ucuz bir tahmin; MIN düğümünde tersi).

Raporda göstermek için: aynı pozisyonlarda sıralamalı ve sıralamasız alpha-beta'nın düğüm sayıları karşılaştırılır (Bölüm 7.10).

### 7.7 Transposition table (slayt 16)

- Anahtar: Zobrist `hash`. Değer: `{ depth, value, flag, bestMove }`. `flag`: `EXACT` | `LOWER` (β kesmesi) | `UPPER` (α kesmesi).
- Kayıt, sadece mevcut aramadaki kalan derinlikten daha derin ya da eşit aramalardan geldiyse kullanılır.
- Boyut sınırı \~200.000 kayıt; dolduğunda sığ kayıtlar çıkarılır. Her yeni oyunda temizlenir.
- **Sayaç:** TT isabet (hit) sayısı Zihin Paneli'nde gösterilir.
- Bu oyunda transposition'lar doğal olarak oluşur: farklı kayma sıraları aynı kırık karo kümesine ve aynı konumlara varabilir.

### 7.8 Trace (arama olay kaydı)

Wow katmanlarının ve Eğitim Modunun tek veri kaynağı. Algoritma kodu sadece `trace.emit(...)` çağırır, görselleştirme yapmaz.

| Olay | Alanlar | Ne zaman |
| --- | --- | --- |
| `enter` | nodeId, parentId, move, depth, kind (MAX/MIN), α, β | Düğüme girildiğinde |
| `leaf` | nodeId, value, reason (`terminal` / `cutoff` / `tt`) | Yaprakta değer hesaplanınca |
| `update` | nodeId, value, α, β | Bir çocuktan dönünce değer ya da α/β değişince |
| `prune` | nodeId, skippedMoves\[\] | Kalan çocuklar budandığında |
| `exit` | nodeId, value, bestMove | Düğümden çıkılırken |

**Kayıt modları:**

- `off`: Sadece sayaçlar (en hızlı).
- `summary` (normal oyun): sayaçlar + kök ve ilk 2 seviyenin olayları + en iyi yol (principal variation) + hayalet dizileri için kökün ilk 2 seviyesinden örneklenmiş en fazla 40 hamle dizisi.
- `full` (Eğitim Modu): bütün olaylar, en fazla 5.000 olay. Limit aşılırsa uyarı verilir (4×4 ve derinlik ≤ 3'te aşılmamalı).

### 7.9 Seviyeler

| Seviye | Algoritma | Derinlik / süre | Eval | Ekstralar |
| --- | --- | --- | --- | --- |
| 🐣 Yavru | Minimax | 2 | E1 | Eşit iyi hamlelerden tohumlu rastgele seçim; Geri Al açık |
| 🐧 Penguen | Alpha-beta | 4 | E1 | — |
| 👑 İmparator | Alpha-beta + iterative deepening | 1,5 sn | E4 | Move ordering + transposition table |

### 7.10 Karşılaştırma (benchmark) aracı

Rapor ve sunum için sayı üretir:

- `npm run bench` komutu: 20 sabit test pozisyonunda (oyunun başı, ortası, sonu) şu varyantları aynı derinlikte çalıştırır: Minimax · Alpha-beta · Alpha-beta + ordering · Alpha-beta + ordering + TT.
- Her biri için: bulunan hamle, puan, düğüm sayısı, süre. Çıktı `docs/bench.csv`.
- Beklenti: hepsi aynı puanı bulur; düğüm sayısı her adımda azalır (slayt 15'teki O(b^m) → O(b^(m/2)) fikri).
- Oyun içinde de aynısı: Zihin Paneli'ndeki "Minimax ile karşılaştır" butonu mevcut pozisyonu iki yöntemle çözüp sonuçları yan yana gösterir.

## 8. Wow katmanları ve Eğitim Modu

Dört özelliğin hepsi gerçek aramadan gelen trace'i gösterir; hiçbiri "sahte" animasyon değildir. Bu, sunumda söylenecek önemli bir cümle: "Ekranda gördüğünüz her şey AI'ın gerçekten hesapladığı şey."

### 8.1 Katman 1 — Sayaçlar (Zihin Paneli üst kısmı)

Her AI hamlesinden sonra güncellenir; sayılar sıfırdan hızla yukarı sayarak gelir.

- "**12.430** durum düşündüm" (ziyaret edilen düğüm)
- "**8.112** dalı budadım ✂️" (budanan çocuk)
- "**5** hamle ileriyi gördüm" (ulaşılan derinlik) · "**0,8** sn" · "**312** kez hafızamdan hatırladım" (TT hit, sadece İmparator)
- **Puan göstergesi:** AI'ın kendi gözünden puanı (örn. +4) ve kısa bir yorum: ≤ −5 "Zor durumdayım", −4..+4 "Dengeli", ≥ +5 "Öndeyim", kesin kazanç "Kazandım, kaçış yok".
- **"Kim önde?" çizgisi:** Oyun boyunca her AI hamlesindeki puanı gösteren küçük bir çizgi grafik.
- **"Minimax ile karşılaştır" butonu:** Mevcut pozisyonu aynı derinlikte minimax ile de çözer; iki yatay çubuk (düğüm sayısı) ve "Aynı hamle, %87 daha az düşünerek" gibi bir cümle gösterir.

### 8.2 Katman 2 — Üst ağaç (Zihin Paneli alt kısmı)

Ağacın tamamı sığmadığı için sadece kök ve ilk iki seviye gösterilir (`summary` trace).

- **Kök:** şu anki pozisyon (MAX △).
- **1. seviye:** AI'ın hamle seçenekleri. Arama sırasıyla soldan sağa; en fazla 8 tanesi görünür, kalanları "+14 hamle daha" kutusunda toplanır (tıklayınca açılır).
- **2. seviye:** Bir seçeneğe tıklayınca açılır; oyuncunun o hamleye verebileceği cevaplar (MIN ▽). Budanan cevaplar gri, üzerlerinde makas.
- Her düğümde: hamle ("A1 → D4"), puan, α/β rozeti. Budanmış düğümler gri ve kesikli; seçilen yol yeşil. (Görsel dil: Bölüm 4.8.)
- **Hover:** Bir düğümün üzerine gelince o hamle tahtada hayalet penguenle önizlenir.
- **Animasyon:** AI düğünürken ağaç boş başlar; sonuç gelince düğümler arama sırasıyla \~1 saniyede tek tek belirir, budananlar griye döner, en son seçilen yol yeşil yanar.

### 8.3 Katman 3 — Hayalet Penguenler (tahta üzerinde)

- AI'ın hamlesi tahtada oynanmadan önce (\~1,5–2 sn), trace'ten örneklenen hamle dizileri tahtada **yarı saydam hayalet penguenlerle (oyuncunun hamleleri penguin\_ghost\_blue, AI'ın hamleleri penguin\_ghost\_red ile)** hızlıca oynatılır: "ben buraya, o oraya, sonra ben…" (dizi başına en fazla 3 hamle).
- Hayaletin bıraktığı karolar silik bir çatlakla gösterilir; dizi bitince tahta eski haline döner.
- **Budanan bir dala** giren hayalet kısa bir an kırmızı yanıp kaybolur.
- Sonunda **seçilen yol** kalır: AI'ın hamlesi kalın kırmızı ok, oyuncudan beklediği cevap kesikli mavi ok. Ardından gerçek penguen kayar.
- Üst bardan açılır/kapanır; hız ayarı: Yavaş / Normal / Hızlı. Kapalıyken AI hemen oynar.
- **Dürüstlük kuralı:** Sadece trace'te gerçekten bulunan diziler oynatılır; arama zaten bitmiş olduğu için bu, gerçek aramanın yavaşlatılmış tekrarıdır.

### 8.4 Bölge haritası (opsiyonel anahtar)

Açıkken her karo, oraya daha önce ulaşabilen penguenin renginde yarı saydam boyanır (eşitse gri). Her hamleden sonra yumuşak geçişle güncellenir. Hesap: Bölüm 7.4'teki iki BFS. Oyuncuya "bu bölge senin" sezgisini verir, E4 eval'ını da görselleştirir.

### 8.5 Eğitim Modu

Amaç: slayt 11'deki alpha-beta adımlarını (a)–(f) bu oyunun küçük bir pozisyonunda adım adım göstermek.

- **Tahta:** 4×4. **Derinlik:** 2 ya da 3. **Algoritma:** Minimax ya da Alpha-beta. Trace modu `full`.
- **Hazır pozisyonlar** (`training/positions.ts`), en az 4 tane:
  1. "Başlangıç": boş 4×4.
  2. "Slayt 11": ikinci seçeneğin ilk cevabının budamaya yol açtığı (slayttaki C düğümü gibi) elle seçilmiş bir pozisyon.
  3. "Kötü sıralama": slayt 14'teki gibi hiç budama olmayan bir pozisyon; move ordering açılınca budamanın ortaya çıktığı gösterilir.
  4. "Oyun sonu": 1–2 hamlede biten, terminal yaprakları olan bir pozisyon.
- **Kontroller:** ▶ Adım (bir trace olayı), ◀ Geri, ⏩ Oynat (0,5 / 1 / 2 olay/sn), ⏮ Başa sar, "Move ordering" anahtarı.
- **Ağaç alanı:** Ağacın tamamı çizilir (katmanlı yerleşim, çocuklar soldan sağa üretim sırasıyla). Henüz ziyaret edilmeyen düğümler silik, aktif düğüm sarı çerçeveli. Budanan düğümler üretilmediği için **kesikli silik kutu** olarak gösterilir ("buraya hiç bakılmadı").
- **Tahta eşleşmesi:** Aktif düğümün pozisyonu soldaki 4×4 tahtada gösterilir.
- **Sayaç şeridi:** ziyaret edilen düğüm / toplam düğüm, budanan sayısı. Minimax ve alpha-beta aynı pozisyonda çalıştırılınca iki sayı yan yana kalır.
- **Açıklama kutusu:** Her olay için bir Türkçe cümle (`training/explain.ts`):

| Olay | Şablon |
| --- | --- |
| `enter` (MAX) | "{hamle} pozisyonuna bakıyorum. Sıra AI'da (MAX). Şu an α={α}, β={β}." |
| `enter` (MIN) | "{hamle} pozisyonuna bakıyorum. Sıra oyuncuda (MIN), AI'ın puanını en aza indirmeye çalışır." |
| `leaf` (cutoff) | "Derinlik sınırına geldim. Eval: AI'ın {my} hamlesi, oyuncunun {opp} hamlesi var → {value}." |
| `leaf` (terminal) | "Oyun bitti: {kaybeden} hamle yapamıyor → {value}." |
| `update` (MAX) | "Daha iyi bir seçenek buldum: {value}. Artık bu düğüm en az {value} (α={α})." |
| `update` (MIN) | "Oyuncu daha iyi bir cevap buldu: {value}. Bu düğüm en fazla {value} (β={β})." |
| `prune` | "Bu düğüm en fazla {value} olabilir ama MAX'ın elinde zaten {α} var. Kalan {n} seçeneğe bakmama gerek yok ✂️" (MIN tarafı için simetrik cümle) |
| `exit` | "Bu düğümün kesin değeri {value}. Yukarıya bildiriyorum." |

- **(İyi olur) "Sen tahmin et" alt modu:** Değerler gizli, kullanıcı hangi dalların budanacağını tıklayarak tahmin eder, sonra AI'ın sonucu gösterilir. Sınav hazırlığı gibi çalışır; sunumda hocaya çok iyi bir "wow" anı olur.

## 9. Geliştirme aşamaları

Kod 11 aşamada (0–10) ilerler; her aşama ayrı bir branch + pull request olur ve kabul kriterleri sağlanmadan sonrakine geçilmez. Tasarım paralel ilerler: tasarım dosyaları geldikçe Aşama 9'da (ya da daha erken) yerine takılır. Proje teslim tarihi henüz bu plana yazılmadı; tarih belli olunca aşamalara takvim eklenmeli.

### Aşama 0 — Kurulum

Vite + React + TypeScript projesi, ESLint/Prettier, Vitest, GitHub Actions ile GitHub Pages yayını, `public/assets/` klasörleri ve varlık manifesti (placeholder'larla), README.

- [ ] Boş uygulama GitHub Pages linkinde açılıyor
- [ ] `npm run dev`, `npm test`, `npm run build` sorunsuz çalışıyor

### Aşama 1 — Oyun motoru

`engine/` (Bölüm 6) ve testleri.

- [ ] Bölüm 10.1'deki motor testlerinin hepsi geçiyor
- [ ] Rastgele hamle yapan iki oyuncu 1.000 oyunu hatasız bitiriyor ve her oyun en fazla N² − 2 hamle sürüyor

### Aşama 2 — Oynanabilir oyun (placeholder grafikle)

Tahta bileşeni, yasal hedef vurgusu, kayma yolu, tıklayarak hamle, çatlama, bitiş modalı, basit Ana Menü. İlk sürüm iki insan oyuncunun aynı bilgisayarda sırayla oynadığı mod (geliştirme ve test için).

- [ ] Kurallara tam uygun bir oyun baştan sona oynanabiliyor
- [ ] Yasal olmayan karoya tıklamak hiçbir şey yapmıyor

### Aşama 3 — AI çekirdeği

Minimax, alpha-beta, E1, Web Worker, trace `off` modu, Yavru ve Penguen seviyeleri.

- [ ] 20 test pozisyonunda minimax ve alpha-beta aynı puanı buluyor
- [ ] Penguen seviyesi hamlesini 1 saniyenin altında yapıyor; bu sırada arayüz donmuyor
- [ ] Yavru seviyesinde Geri Al çalışıyor

### Aşama 4 — İmparator seviyesi ve benchmark

Iterative deepening, zaman limiti, move ordering, transposition table, E4, `npm run bench`.

- [ ] İmparator her zaman 1,5 sn + 100 ms içinde hamle yapıyor
- [ ] İmparator, Penguen seviyesine karşı 20 oyunun (10'u başlayarak) en az 14'ünü kazanıyor
- [ ] `docs/bench.csv` üretiliyor; tüm varyantlar aynı puanı bulup düğüm sayıları her adımda azalıyor

### Aşama 5 — Katman 1: Sayaçlar

Trace `summary` modu, Zihin Paneli iskeleti, sayaçlar, puan göstergesi, "Kim önde?" çizgisi, "Minimax ile karşılaştır" butonu.

- [ ] Panel her AI hamlesinden sonra doğru sayılarla güncelleniyor (bench ile aynı sayılar)
- [ ] Panel kapalıyken AI'ın hızı değişmiyor

### Aşama 6 — Katman 2: Üst ağaç

TreeView bileşeni, kök + 2 seviye, tıklayıp açma, hover önizleme, beliriş animasyonu.

- [ ] Ağaçtaki seçili (yeşil) yol, AI'ın oynadığı hamleyle aynı
- [ ] Budanan düğümler gri ve makas ikonlu; sayıları sayaçla tutarlı

### Aşama 7 — Katman 3: Hayalet Penguenler + Bölge haritası

GhostLayer, dizilerin oynatılması, budanan dizinin kırmızı yanıp sönmesi, son oklar, hız ayarı, TerritoryLayer.

- [ ] Oynatılan her dizi trace'te gerçekten var
- [ ] Katman kapalıyken AI beklemeden oynuyor
- [ ] Bölge haritası her hamleden sonra doğru güncelleniyor

### Aşama 8 — Eğitim Modu

Trace `full` modu, 4×4 hazır pozisyonlar, tam ağaç yerleşimi, adım/geri/oynat kontrolleri, açıklama cümleleri, minimax/alpha-beta karşılaştırması, move ordering anahtarı.

- [ ] "Slayt 11" pozisyonunda budama, slayttaki C düğümüne karşılık gelen yerde oluyor
- [ ] ◀ Geri ile her adımdan geriye dönülünce ağaç ve tahta doğru haline dönüyor
- [ ] Aynı pozisyonda minimax'ın düğüm sayısı ≥ alpha-beta'nınki

### Aşama 9 — Tasarımların entegrasyonu ve his

Gelen tüm tasarım dosyaları, renk ve yazı tipi tokenları, penguen pozlarının doğru anlarda değişmesi, kayma/çatlama/su sıçraması animasyonları, oyun içi espri metinleri (Bölüm 13), Nasıl Oynanır modalı.

- [ ] Bölüm 4'teki tüm "Zorunlu" varlıklar oyunda görünüyor
- [ ] Bölüm 13'teki espri metinleri doğru anlarda görünüyor

### Aşama 10 — Cila ve teslim malzemeleri

Hata düzeltme, farklı ekran boyutları, README (oyun linki, ekran görüntüleri, GIF), rapor için bench grafikleri ve Bölüm 12'deki slayt–kod tablosu.

- [ ] Oyun Chrome, Firefox ve Safari'de 1366×768 ve 1920×1080 ekranlarda sorunsuz
- [ ] README'de oyun linki, özellik listesi ve en az 3 ekran görüntüsü var

## 10. Test planı

Motor ve AI otomatik testlerle, arayüz elle kontrol listesiyle test edilir. Testler `tests/` klasöründe, Vitest ile.

### 10.1 Motor testleri

- Başlangıçta 7×7 tahtada her penguenin yasal hamle sayısı doğru (mavi (0, 0)'dan sağa 6, aşağı 6, çaprazda 5 karo kayabilir, çünkü çaprazın sonunda kırmızı penguen var: toplam 17).
- Kırık karo, rakip penguen ve tahta kenarı kaymayı durduruyor; üzerlerinden geçilemiyor.
- `result` sonrası başlangıç karosu kırık, aradaki karolar sağlam, sıra değişmiş.
- `result` eski durumu değiştirmiyor (immutability).
- Hamlesi olmayan oyuncu için `isTerminal` true, `utility` doğru işaretli.
- Aynı duruma farklı hamle sıralarıyla varılınca hash aynı; farklı durumlarda farklı.

### 10.2 AI testleri

- **Doğruluk:** 20 test pozisyonunda minimax, alpha-beta, alpha-beta + ordering ve alpha-beta + ordering + TT aynı derinlikte **aynı puanı** buluyor.
- **Bariz hamleler:** Tek hamlede kazanma fırsatı olan pozisyonda AI o hamleyi oynuyor; tek hamlede kaybetme tehdidi olan pozisyonda tehditten kaçıyor.
- **Budama:** Alpha-beta'nın düğüm sayısı her test pozisyonunda minimax'ınkinden küçük ya da eşit.
- **Zaman:** İmparator hiçbir pozisyonda süre limitini 100 ms'den fazla aşmıyor.
- **Trace tutarlılığı:** `full` trace'teki `enter` sayısı = düğüm sayacı; her `enter`'ın bir `exit`'i var; `prune` olaylarındaki atlanan hamle toplamı = budanan çocuk sayacı.
- **Determinizm:** Aynı pozisyon ve ayarlarla iki kez çalıştırılan arama aynı hamleyi ve aynı trace'i üretiyor.

### 10.3 Elle kontrol listesi (her aşama sonunda)

- [ ] Üç seviyede de baştan sona bir oyun oynandı (oyuncu başlayarak ve AI başlayarak)
- [ ] AI düşünürken animasyonlar ve butonlar akıcı
- [ ] Yeniden Başla ve Menü butonları AI düşünürken basılınca arama iptal ediliyor
- [ ] Zihin Paneli, Hayalet Penguenler ve Bölge haritası açılıp kapanıyor ve tercih hatırlanıyor
- [ ] Eğitim Modunda dört hazır pozisyonun hepsi sonuna kadar adımlanabiliyor
- [ ] Tasarım dosyası olmayan varlıkların yerinde placeholder görünüyor, oyun bozulmuyor

## 11. Coding agent için talimatlar

Bu bölüm, planı ve repo linkini alan coding agent'a doğrudan hitap eder.

**Senin görevin:** Bu plandaki Penguin Meltdown oyununu, Bölüm 9'daki aşama sırasıyla, GitHub reposunda (<https://github.com/goksubulut/penguins>) geliştirmek.

1. **Önce planı repoya koy:** Bu dokümanı `docs/PLAN.md` olarak ekle. Kararların kaynağı bu dosyadır; plana aykırı bir şey yapman gerekirse önce sor, ardından `docs/PLAN.md`'yi güncelle.
2. **Aşama aşama ilerle:** Her aşama için `phase-N-kısa-ad` adlı bir branch aç, işi bitirince pull request oluştur. PR açıklamasına o aşamanın kabul kriterlerini işaretli liste olarak koy ve her birinin nasıl doğrulandığını yaz.
3. **Testler önce yeşil:** Kabul kriterleri ve Bölüm 10 testleri geçmeden PR'ı hazır sayma. `npm test` ve `npm run build` her PR'da çalışmalı.
4. **Motor ve AI saf kalsın:** `engine/` ve `ai/` içinde React, DOM ya da zamanlayıcı kullanma (zaman limiti hariç). Görselleştirme sadece trace üzerinden.
5. **İsimler slaytlarla aynı:** `actions`, `result`, `isTerminal`, `utility`, `toMove`, `alphaBeta`, `minimax`, `evaluate`, `isCutoff`. Fonksiyonların başına hangi slayt kavramına karşılık geldiğini yazan kısa bir yorum ekle (örn. `// Slayt 13: α = MAX için "en az"`). Bu yorumlar raporda kullanılacak.
6. **Tasarım dosyaları henüz yok:** Bölüm 4'teki her varlık için `ui/assets/manifest.ts`'te bir kayıt ve basit bir placeholder (renkli daire penguen, düz kare karo, emoji ikon) hazırla. Dosya `public/assets/...` altında tablodaki adla bulununca otomatik onu kullan. Tasarım dosyalarını kendin çizmeye ya da internetten indirmeye çalışma.
7. **Renkler ve yazı tipleri** `public/assets/theme.json`'dan okunsun; dosya yoksa Bölüm 4.7'deki önerilen değerler varsayılan olsun.
8. **Arayüz metinleri Türkçe,** kod ve yorumlar İngilizce ya da Türkçe olabilir (tutarlı ol). Tüm arayüz metinlerini tek bir `ui/strings.ts` dosyasında topla.
9. **Belirsizlikte:** Küçük kararlarda en basit seçeneği seç ve PR açıklamasında belirt. Kuralları, seviye ayarlarını ya da wow katmanlarının davranışını değiştiren kararlar için sor.
10. **Yapma:** Online mod, hesap sistemi, analitik, üçüncü parti oyun motoru (Phaser, Unity vb.), plan dışı algoritma (örn. derin öğrenme). Ana algoritma alpha-beta olarak kalmalı.

**Ek kurallar:**

- **Oyunun adı** "Penguin Meltdown". Ad değişebilir: adı yalnızca `ui/strings.ts` içinde tek bir sabitte (`GAME_NAME`) tut; sayfa başlığı (`<title>`), menü ve README bu sabitten ya da tek bir yerden beslensin.
- **Ses yok:** Ses dosyası, ses kütüphanesi, ses ayarı ya da ses kodu ekleme.
- **Sadece masaüstü tarayıcı:** Mobil düzen ya da dokunmatik kontroller için ek iş yapma; 1366×768 ve üzeri ekranlarda düzgün görünmesi yeterli.
- **Başlangıç seçimi** sadece "Ben" ya da "AI"; rastgele seçenek yok.
- **Tasarım dosyaları** Bölüm 4'teki adlarla `public/assets/` altına gelecek. Gelmeyen her dosya için placeholder kullan; dosya gelince kod değişmeden görünsün.

**Her aşama sonunda bildir:** ne yapıldı, kabul kriterlerinin durumu, GitHub Pages linki, bir sonraki aşama için tasarımcıdan beklenen dosyalar (varsa).

## 12. Slayt–kod eşleşme tablosu

Raporun "Uygulanan algoritmalar" bölümü bu tablodan çıkar; sunumda da tek slayt olarak gösterilebilir. Slayt numaraları Adversarial Search and Games slaytlarına, BFS ise Solving Problems by Searching slaytlarına aittir.

| Ders kavramı | Slayt | Kodda | Oyunda nerede görünür |
| --- | --- | --- | --- |
| Oyun tanımı (S0, TO-MOVE, ACTIONS, RESULT, IS-TERMINAL, UTILITY) | 4 | `engine/rules.ts`, `engine/moves.ts` | Tüm kurallar |
| Game tree | 5 | `ai/trace.ts` | Zihin Paneli ağacı, Eğitim Modu |
| Minimax | 6–8 | `ai/minimax.ts` | Yavru seviyesi, karşılaştırma butonu, Eğitim Modu |
| Alpha-beta pruning (α "en az", β "en fazla") | 10–13 | `ai/alphabeta.ts` | Penguen ve İmparator seviyeleri, budanan dallar, Eğitim Modu |
| Move ordering, O(b^(m/2)) | 14–15 | `ai/ordering.ts` | İmparator, bench, Eğitim Modu "Kötü sıralama" pozisyonu |
| Transposition table | 16 | `ai/transposition.ts`, `engine/hash.ts` | İmparator, "hafızamdan hatırladım" sayacı |
| Heuristic evaluation function | 17–18 | `ai/evaluate.ts` (E1–E3) | Puan göstergesi, yaprak değerleri |
| Weighted linear function | 19–21 | `ai/evaluate.ts` (E4) | İmparator seviyesi |
| Cutting off search (IS-CUTOFF, depth limit) | 22 | `ai/minimax.ts`, `ai/alphabeta.ts` | Seviyelerin derinlik ayarı |
| Iterative deepening + zaman limiti | 22 | `ai/iterative.ts` | İmparator, "5 hamle ileriyi gördüm" sayacı |
| Breadth-first search | Searching | `ai/territory.ts` | Bölge haritası, E4'teki bölge terimi |

**Bilerek kapsam dışı bırakılanlar (raporda kısaca belirtilebilir):** Quiescence search ve horizon effect (slayt 23–25; bu oyunda "taş alma" gibi değerlendirmeyi aniden değiştiren hamle yok), forward pruning ve ProbCut (26–27), MCTS (28–31), chance node'lu stochastic oyunlar (32–33; oyunda şans yok). Gelecek çalışma olarak: "İmparator'a alternatif bir MCTS seviyesi eklenip alpha-beta ile karşılaştırılabilir."

> **Güncelleme (Aşama 11):** MCTS (🦭 Fok seviyesi) ve şanslı oyun (Erime modu + expectiminimax) eklendi; ayrıntılar `docs/TODO.md` Aşama 11 ve `docs/RAPOR.md` 3.7–3.8.

## 13. Oyun içi espri metinleri

Oyuna küçük İngilizce kelime oyunları serpiştirilir. Arayüz Türkçe kalır; bu dört ifade oyunun adı gibi İngilizce bırakılır. Hepsi `ui/strings.ts` içinde tutulur ve kodla çizilen küçük bir konuşma balonu (`SpeechBubble` bileşeni: beyaz, yuvarlak köşeli, penguenin üstünde, \~1,5 sn görünüp kaybolur) ya da ipucu kutusu (tooltip) ile gösterilir.

| Metin | Anlamı / esprisi | Nerede görünür |
| --- | --- | --- |
| **Waddle I Do Now?** | "What do I do now?" + waddle (penguenin paytak yürüyüşü) | Hamlesi kalmayan penguenin üstünde konuşma balonu, panic pozuyla birlikte, düşmeden hemen önce |
| **Slip Happens** | "Shit happens" kalıbı + kayma (slip) | Kaybetme ekranında "Suya düştün!" başlığının altında alt başlık |
| **Cold Feet** | "Son anda korkmak" deyimi + üşüyen ayaklar | AI'ın puanı tek hamlede 8 ya da daha fazla düştüğünde kırmızı penguenin üstünde konuşma balonu |
| **No Floe Zone** | "No-go zone" (girilmez bölge) + floe (yüzen buz) | Fare kırık bir karonun (delik) üzerindeyken ipucu kutusu |

Balonlar aynı anda en fazla bir tane görünür; aynı metin bir oyunda en fazla iki kez çıkar (sıkıcı olmaması için). "No Floe Zone" ipucu kutusu bu sınırın dışındadır.
