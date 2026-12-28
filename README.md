# Chess Opening Profile

**[English](#chess-opening-profile) · [Türkçe](#türkçe)**

A zero-server, client-side static web app that analyzes any Chess.com player's opening repertoire directly in the browser using the Chess.com Public API — showing which openings earn points and which ones cost you.

## This project is now part of [Chess Hub](https://github.com/ahmetakif-dev/chess-hub)

## Features

- **Zero-Server & Free Architecture:** All API requests and calculations run directly in the user's browser (no central rate-limit bottleneck and no hosting cost).
- **Color, First-Move & Time-Control Filters:**
  - Color: **White** / **Black**
  - First move: **All** / **1. e4** / **1. d4** / **Other** *(with ECO and opening-family transposition correction)*
  - Time control: **All** / **Bullet** / **Blitz** / **Rapid** *(rated standard games only; excludes `Chess960`, `daily`, unrated, and `aborted` games)*
- **Up to 1,000 Games:** Fetch and analyze up to 1,000 eligible games per selected time control directly from newest monthly archives backwards.
- **Opening Families, ECO Codes & Drill-Down:** Openings are grouped by family with ECO codes; click any row to expand sub-variations.
- **Smart Weak-Spot Analysis:** Compares each opening against your baseline within the same color and time control using `games × (overall_score − opening_score)`. A minimum game threshold and info tooltips (`i`) help prevent small-sample noise.
- **Automatic 4 MB LRU Cache:** Completed monthly archives are compacted and stored in your browser's `localStorage`; when usage exceeds 4 MB, the least recently used entries are evicted automatically in the background.
- **TR / EN Language Support:** Interface text, number/percentage formatting, and error messages switch instantly without reloading the page.
- **Dynamic Design:** Dark and light themes with a subtle animated purple–blue aurora background and responsive layout.

## Screenshots
<img width="512" height="253" alt="image" src="https://github.com/user-attachments/assets/bc93efb9-9ca5-4924-aa4c-2786db8e92ea" />
<img width="512" height="253" alt="image" src="https://github.com/user-attachments/assets/412946f8-35c7-4ef3-b585-cfd56939216c" />
<img width="512" height="253" alt="image" src="https://github.com/user-attachments/assets/7b057be8-be27-44a3-9462-ea77e7f49627" />
<img width="512" height="253" alt="image" src="https://github.com/user-attachments/assets/5e814c77-533c-43b9-9f5e-a33a6a8e9e02" />


## Run Locally

Because the app uses ES Modules (`type="module"`), open it via a simple local HTTP server instead of double-clicking `index.html`:

```bash
# With Python 3
python -m http.server 8000
# then open http://localhost:8000 in your browser

# or with Node.js
npx serve
```

## Project Structure

```text
chess-opening-profile/
├── index.html       # UI layout and filter controls
├── style.css        # Theme, animated aurora background, and responsive styles
├── docs/            # README screenshots
└── js/
    ├── api.js       # Chess.com Public API, sequential fetching, and 4 MB LRU cache
    ├── analysis.js  # ECOUrl parser, transposition logic, and point-impact math
    └── app.js       # State management, TR/EN i18n, table sorting, and KPI rendering
```

## Tech Stack

- HTML5, CSS3, Vanilla JavaScript (ES Modules)
- [Chess.com Public API](https://www.chess.com/news/view/published-data-api)

## Disclaimer

This tool is not officially affiliated with Chess.com. All data is processed directly in your browser via the Chess.com Public API.

---

## Türkçe

**Satranç Açılış Profili**, Chess.com kullanıcı adını girerek hangi açılışlarda puan kazandığını ve hangilerinde zorlandığını ücretsiz, hızlı ve tamamen tarayıcı taraflı olarak analiz eden statik web uygulamasıdır.

### Öne Çıkan Özellikler

- **Sunucusuz & Ücretsiz Mimari:** Tüm API istekleri ve hesaplamalar doğrudan kullanıcının tarayıcısında çalışır (merkezi rate-limit darboğazı ve hosting maliyeti yoktur).
- **Renk, İlk Hamle ve Zaman Kontrolü Filtreleri:**
  - Renk: **Beyaz** / **Siyah**
  - İlk hamle: **Tümü** / **1. e4** / **1. d4** / **Diğerleri** *(ECO ve açılış ailesi bazlı transpozisyon düzeltmeli)*
  - Zaman kontrolü: **Tümü** / **Bullet** / **Blitz** / **Rapid** *(yalnızca puanlı standart oyunlar; `Chess960`, `daily`, puansız ve `aborted` oyunlar hariç)*
- **1000 Oyuna Kadar Analiz:** Seçilen zaman kontrolünde en güncel aylardan geriye doğru 1000 uygun oyuna kadar analiz yapılabilir.
- **Açılış Ailesi, ECO ve Drill-Down:** Açılışlar aile bazında ECO kodlarıyla gruplanır; satıra tıklayarak alt varyasyon kırılımları açılır.
- **Akıllı Zayıf Nokta Analizi:** Oyun sayısı × `(genel skor − açılış skoru)` formülüyle aynı renk ve zaman kontrolü içinde karşılaştırma yapılır. Minimum oyun eşiği ve bilgi kutuları (`i`) sayesinde küçük örneklemlerin yanıltıcı etkisi önlenir.
- **Otomatik 4 MB LRU Önbellek:** Bitmiş aylar kullanıcının kendi tarayıcısındaki `localStorage` alanına sıkıştırılarak kaydedilir; 4 MB üstünde en eski erişilen kayıtlar arka planda otomatik temizlenir.
- **TR / EN Dil Desteği:** Arayüz, tarih/yüzde biçimleri ve hata mesajları sayfa yenilenmeden anında değişir.
- **Dinamik Görünüm:** Koyu/açık mod destekli, mor–mavi aurora arka planlı, hafif ve duyarlı (responsive) tasarım.

### Ekran Görüntüleri

<img width="512" height="253" alt="image" src="https://github.com/user-attachments/assets/adaa8f38-c41f-46fe-94b5-185e7e84b3c0" />
<img width="512" height="253" alt="image" src="https://github.com/user-attachments/assets/c817f897-6db2-4aad-8f37-539e08431e85" />
<img width="512" height="253" alt="image" src="https://github.com/user-attachments/assets/4054d3e4-8d35-4928-b05a-0d7305dfdb00" />
<img width="512" height="253" alt="image" src="https://github.com/user-attachments/assets/b4c26977-3b08-4008-899a-863199c491d4" />


### Kurulum ve Yerelde Çalıştırma

Uygulama ES Modules (`type="module"`) kullandığı için `index.html` dosyasını çift tıklamak yerine basit bir yerel HTTP sunucusuyla açman gerekir:

```bash
# Python 3 ile
python -m http.server 8000
# ardından tarayıcıda http://localhost:8000 aç

# veya Node.js ile
npx serve
```

### Yasal Not

Bu araç Chess.com ile resmi olarak bağlantılı değildir. Tüm veriler kullanıcının tarayıcısında doğrudan Chess.com Public API üzerinden işlenir.
