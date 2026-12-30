# Requirements Document

## Introduction

Dokumen ini mendefinisikan persyaratan perbaikan UI/UX Fhreiz Fragrance berdasarkan hasil audit menyeluruh. Perbaikan dikelompokkan dan diurutkan berdasarkan prioritas Tinggi → Sedang → Rendah, mencakup 4 Tinggi + 6 Sedang + 6 Rendah: kontras dan aksesibilitas, perilaku komponen interaktif (sticky checkout, dropdown, filter, select), konsistensi sistem desain monokrom dan komponen Button, penanganan error dan status loading, serta pembersihan detail visual rendah.

Setiap persyaratan memakai kata kunci EARS baku yang didefinisikan di Glosarium (`WHEN` = pemicu/event, `WHILE` = status berkelanjutan, `WHERE` = cakupan/lokasi fitur) dan memiliki kriteria terima konkret yang dapat diverifikasi memakai alat dan prosedur pada bagian Verification Tools and Definition of Done (Colour Contrast Analyser, axe DevTools, Lighthouse, emulator viewport, perintah `rg`, `npm run lint`, `tsc --noEmit`, `npm run build`, `npm run test`).

## Assumptions

- Scope = seluruh temuan audit UI/UX dijadikan 16 tiket berprioritas: 4 Tinggi (Requirement 1–4) + 6 Sedang (Requirement 5–10) + 6 Rendah (Requirement 11–16), masing-masing diskrit, atomik, dan memiliki kriteria terima yang bisa diverifikasi
- Tidak ada redesign visual besar — hanya perbaikan dalam sistem monokrom + komponen Button yang sudah ada
- Perbaikan aksesibilitas (kontras hero utama + hero notes, dropdown keyboard/tap, focus-visible, prefers-reduced-motion) termasuk dalam scope wajib, bukan pelengkap
- Sistem monokrom mencakup palet netral terang dan gelap; mode gelap in-scope untuk verifikasi kontras teks hero (Requirement 1) dan keterlihatan fokus (Requirement 9) ketika sistem mendukung `prefers-color-scheme` atau tema gelap netral tersedia, bukan redesign tema
- Semua klaim "lolos" wajib dibuktikan dengan alat pada bagian Verifikasi; klaim tanpa bukti alat dianggap belum done
- Inventaris animasi (Requirement 4), inventaris panah (Requirement 10), dan hasil normalisasi URL footer (Requirement 12) adalah artefak verifikasi wajib yang dilampirkan pada tiket masing-masing pada path `docs/audit/` yang ditentukan

## Verification Tools and Definition of Done

### Tools dan Prosedur Wajib

- Kontras: Colour Contrast Analyser (CCA) + axe DevTools color-contrast rule, diukur pada hasil render akhir (teks di atas foto + overlay final apa pun yang dipakai) pada viewport 375px (mobile) dan 1280px (desktop), pada tema terang dan tema gelap netral yang didukung. Titik sampel wajib tiga titik per elemen teks: tengah kotak teks, piksel paling terang di bawah teks, piksel paling gelap di bawah teks, dengan overlay final. Fixture referensi wajib dua: terang `#FAF7F2`/putih dan gelap `#171310`. Scrim `::after` dengan `bg-black/60` adalah contoh solusi non-normatif, bukan persyaratan implementasi; persyaratan normatif memakai token scrim pada Glosarium.
- Keyboard dan screen reader: navigasi Tab/Shift-Tab/Escape manual + axe DevTools + NVDA/VoiceOver untuk atribut ARIA. Pola dropdown navigasi adalah disclosure, bukan application menu. Verifikasi pengumuman ganda wajib NVDA/VoiceOver manual, tidak cukup axe saja.
- Tap target: area ketuk efektif minimal 44x44px. Untuk teknik (a) `min-width`/`min-height` dan (b) `padding` diverifikasi via `getBoundingClientRect` ≥44px. Untuk teknik (c) `::before` 44x44 tak terlihat diverifikasi via `window.getComputedStyle(el, '::before')` width/height ≥44px ditambah uji hit manual. Didukung ruler 44x44px overlay di Figma/DevTools + tap test manual pada Chrome Device Toolbar 320px, 375px, 414px, ditambah uji fisik iPhone notch dan Android nav bar untuk safe-area. Jarak antar target diukur edge-to-edge antar area ketuk efektif.
- Gerak: emulasi `prefers-reduced-motion: reduce` di Chrome DevTools Rendering + inspeksi CSS dan JS + `useReducedMotion` dari `framer-motion`, diperiksa terhadap inventaris baseline `docs/audit/animations-baseline.md` yang diambil dari `main@SHA` sebelum perubahan (hero, hover, dropdown, marquee, toast, modal, skeleton, carousel, spinner, focus-ring, dan setiap `@keyframes`/transisi lain yang terdaftar).
- Token terlarang: dua lapis pemindaian wajib nol hasil lapis-1 dan lolos reviu lapis-2: (1) `rg -i -N "teal|cyan|aqua|#14b8a6|#0d9488|#2dd4bf|#5eead4|var\(--teal|shadow-teal|shadow-cyan|teal-|cyan-" --glob '!node_modules' --glob '!.next'` wajib nol hasil termasuk nama token baru `shadow-teal-v2`; (2) `rg -i -N "oklch\(|hsl\(|rgb\(|rgba\(" --glob '!node_modules' --glob '!.next'` direviu baris-per-baris terhadap definisi netral di Glosarium, termasuk pola tanpa string `teal` seperti `oklch(0.7 0.12 180)`, ditambah visual regression halaman terdampak.
- Dead-code dan pemakaian global: `rg -n "glass-card|glass.*card" src` + `rg -n "glass\" *\+|' *\+ *\"glass|\+ *\"-card\"|\+ *'-card'" src` untuk konkatenasi dinamis + `rg -n "@keyframes|float|shimmer-teal|glow-teal" src` + `rg -n "@import.*globals|globals\.css" src` di seluruh repo + inspeksi impor terkait di `src/app/globals.css` dan komponen, wajib nol hasil setelah penghapusan, dengan perbandingan pixelmatch ≤0,1% piksel.
- Panah: `rg -n "→|ArrowRight|Arrow_Right|&rarr;|\\u2192|\\\\u2192|ChevronRight" src` menghasilkan inventaris `docs/audit/arrows.md` kolom file:baris + tangkapan + disposisi + alasan yang ditriase per allowlist Requirement 10 dan dilampirkan pada tiket.
- Footer: duplikasi diperiksa setelah normalisasi kanonis Glosarium (lowercase, collapse `//+`, pastikan `/` awal, kupas scheme+host same-origin, hapus trailing slash tunggal, abaikan query/hash) via query DOM `footer a[href]` + skrip normalisasi dengan output `docs/audit/footer-urls.md`; duplikat setelah normalisasi = gagal; label wajib label kanonis eksak.
- Emoji: `rg -n "🌼|🪵|🌿|🧪" --glob '!node_modules' --glob '!.next'` + `rg -n "1F33C|1FAB5|1F33F|1F9EA|\\u\{1F" --glob '!node_modules' --glob '!.next'` + pencarian `alt`/`src` image mengandung `emoji` di seluruh repo wajib nol hasil.
- Kualitas dan regresi: `npm run lint`, `tsc --noEmit`, `npm run build`, `npm run test` (unit + integration), skor Lighthouse pada Chrome Stabil + Lighthouse versi tercatat + throttling Moto G4 + 4x CPU slowdown (Accessibility ≥90, Best Practices ≥90, Performance tidak regresi >10 poin vs baseline `main@SHA` yang tercatat pada `docs/audit/baseline.md`), dan perbandingan bundle/output build setelah hapus dead-code dan perubahan animasi (tidak ada kenaikan bundle yang tidak didokumentasikan).

### Definition of Done

- `npm run lint` lolos tanpa error
- `tsc --noEmit` lolos tanpa error
- `npm run build` lolos (prerender) tanpa regresi visual pada halaman terdampak dengan ambang pixelmatch ≤0,1%
- `npm run test` lolos tanpa kegagalan
- Ambang Lighthouse pada halaman terdampak terpenuhi (Accessibility ≥90, Best Practices ≥90, Performance tanpa regresi >10 poin vs baseline `main@SHA` tercatat); perbandingan bundle/output build dilampirkan ketika ada penghapusan dead-code atau perubahan animasi
- Bukti alat dilampirkan pada path artefak `docs/audit/` dan pada tiket: skor CCA/axe/Lighthouse, tangkapan layar viewport terang+gelap, output `rg` nol hasil + hasil reviu lapis-2, inventaris animasi/panah, output `lint`/`tsc`/`build`/`test`; tanpa bukti pada path tersebut tiket belum done dan CI menahan merge

## Glossary

- EARS baku: `WHEN <pemicu> THEN sistem SHALL <respons>` untuk event; `WHILE <status> THEN sistem SHALL <respons>` untuk status berkelanjutan; `WHERE <cakupan fitur> THEN sistem SHALL <respons>` untuk lokasi/cakupan. Setiap kriteria terima hanya memiliki satu pemicu dan satu `THEN`. Kata `IF`, `jika`, `bila`, `apabila`, `MAY`, `opsional` tidak dipakai di dalam kriteria terima; kebutuhan pelengkap ditulis sebagai `SHALL` tersendiri atau dikeluarkan dari persyaratan.
- Ambang teks (WCAG 1.4.3): teks besar = render aktual `>= 24px` atau `>= 18.66px` bold dengan ambang 3:1; teks di bawah ambang ukuran tersebut = teks normal dengan ambang 4,5:1. HEADLINE hero tidak diasumsikan selalu besar; ambang mengikuti ukuran render aktual per viewport. Subcopy, CTA, body selalu 4,5:1.
- Fixture referensi: terang `#FAF7F2`/putih dan gelap `#171310`. Kedua fixture dipakai pada kedua viewport 375px dan 1280px serta kedua tema yang didukung.
- Titik sampel CCA: tiga titik per elemen teks pada hasil render akhir: tengah kotak teks, piksel paling terang di bawah teks, piksel paling gelap di bawah teks, dengan overlay final. Nilai terendah dari tiga titik wajib lolos ambang.
- Token scrim (normatif di `src/app/globals.css`): `--overlay-scrim-default` untuk overlay bawaan dan `--overlay-scrim-strong` untuk varian lebih gelap. Contoh `::after bg-black/60` bersifat non-normatif. Varian strong wajib dipakai hingga ambang terpenuhi ketika aset lebih terang daripada fixture terang.
- Hasil kontras outcome-based: persyaratan kontras adalah rasio final yang diukur (4,5:1 teks normal, 3:1 teks besar/ikon UI 3:1), bukan implementasi tertentu. "Setara" berarti setiap kombinasi overlay/token yang memenuhi ambang pada kedua fixture referensi pada kedua viewport dan kedua tema yang didukung memakai titik sampel di atas.
- Token danger: `--color-button-danger-bg`, `--color-button-danger-text`, `--color-button-danger-border`, `--color-button-danger-hover` pada `src/app/globals.css`, dipakai via `<Button variant="danger" />` di `src/components/ui/Button.tsx`. Tampilan error wajib memakai token ini, bukan hex hardcoded.
- Token shadow monokrom/netral: `--shadow-sm`, `--shadow-md`, `--shadow-lg`, `--shadow-card` pada `src/app/globals.css` yang bernilai netral (`rgba(0,0,0,…)` / `oklch` netral). Netral didefinisikan kuantitatif sebagai konjungsi: (chroma `oklch` ≤0,02 atau saturasi `hsl` ≤5%) DAN lolos reviu hue; setiap nilai dengan chroma >0,02 atau saturasi >5% dinyatakan gagal terlepas dari hue, termasuk merah jenuh `oklch(0.6 0.25 30)` dan teal `oklch(0.7 0.12 180)`; hue 140–200° dengan chroma di atas ambang adalah gagal eksplisit. Nama token baru mengandung `teal`/`cyan`/`aqua` dinyatakan gagal terlepas dari nilai. Nilai di luar daftar token yang memenuhi definisi ini dilarang.
- Glass-card: kelas `.glass-card` lama (`backdrop-blur` + shadow berwarna) di `src/app/globals.css`; dinyatakan dead-code dan wajib dihapus beserta seluruh pemakaian, konkatenasi dinamis, dan impornya.
- Monokrom: sistem warna netral (hitam/putih/abu-abu + aksen cokelat netral pada tema) tanpa rona teal/cyan/hijau jenuh.
- Token spasi select (normatif di `src/app/globals.css`): `--spacing-select-icon-offset` untuk jarak ikon dari tepi dan `--spacing-select-icon-padding` untuk ruang teks terhadap ikon. Nilai hardcoded `right-3`/`pr-8` dilarang.
- Focus token surface-aware (wajib dipakai): terang `--color-focus-ring-light` untuk permukaan terang, gelap `--color-focus-ring-dark` untuk permukaan gelap. Implementasi wajib `outline: 2px solid <token>; outline-offset: 2px` dengan token dipilih per permukaan berdampingan hingga kontras 3:1 terpenuhi, termasuk permukaan gelap pada tema terang seperti hero overlay gelap. `currentColor` dilarang sebagai warna outline karena tidak menjamin 3:1.
- Skala stacking: token lapisan `--z-bottom-nav < --z-sticky-checkout < --z-toast < --z-modal`. Sticky checkout wajib di atas konten dan bottom-nav, wajib di bawah toast kritikal dan dialog modal yang terbuka.
- Teknik hit-area yang disetujui: salah satu dari (a) `min-width`/`min-height` 44px, (b) ekspansi `padding` hingga kotak ≥44px, atau (c) ekspansi tak terlihat `::before` absolut 44x44px. Teknik yang dipakai wajib didokumentasikan per kontrol. Verifikasi (a)/(b) via `getBoundingClientRect`, verifikasi (c) via `getComputedStyle(::before)` + uji hit manual.
- Inventaris animasi baseline: tabel artefak `docs/audit/animations-baseline.md` yang diambil dari `main@SHA` sebelum perubahan, mendaftarkan setiap animasi/transisi/`@keyframes`/animasi JS (minimal hero, hover, dropdown, marquee, toast, modal, skeleton, carousel, spinner, focus-ring) dengan disposisi non-esensial vs padanan statis. Non-esensial = hero, hover, dropdown, marquee, toast, modal, carousel, shimmer skeleton, spinner berulang. Padanan statis = blok statis skeleton tanpa shimmer, indikator statis Requirement 11, transisi focus-ring instan 0ms via `--motion-static`.
- Token gerak aman: `--motion-static` dengan durasi 0ms untuk render instan ketika `prefers-reduced-motion: reduce` aktif. Selektor global `* { animation: none !important; transition: none !important; }` dilarang.
- Siklus retry: aktivasi retry mengatur `isRetrying=true`, menonaktifkan tombol (`disabled` + `aria-busy="true"`), mengabaikan aktivasi paralel selama `isRetrying=true`, memicu ulang permintaan sama, wajib mereset `isRetrying=false` + mengaktifkan ulang tombol pada settle atau timeout 15 detik, membatalkan permintaan pada unmount tanpa update status setelah unmount, tidak melakukan retry otomatis pada event `online`, dan memakai timer tunggal 15 detik yang tidak direset oleh pemulihan koneksi di tengah jalan.
- Error vs empty-state: error = kegagalan pemuatan (offline, timeout, 5xx) memakai token danger + `role="alert"` + salinan eksak katalog; empty-state = pemuatan berhasil dengan nol hasil, bukan error, memakai gaya netral tanpa `role="alert"`/token danger.
- Salinan error katalog (eksak): offline `Anda offline. Periksa koneksi lalu coba lagi.`, timeout `Permintaan habis waktu setelah 15 detik. Coba lagi.`, 5xx `Terjadi galat server. Coba lagi nanti.`.
- Salinan status: sticky checkout navigasi `Menuju pembayaran…`, tombol loading `Memproses…`, tombol sibuk sticky `Memproses pembayaran…`.
- Normalisasi URL kanonis: lowercase path, collapse `//+` menjadi `/`, pastikan `/` awal, kupas scheme+host same-origin sehingga `https://toko.id/katalog` = `/katalog`, hapus satu trailing slash, abaikan query dan hash. `/katalog`, `/katalog/`, `//katalog`, `katalog`, `/katalog?ref=footer`, `https://toko.id/katalog#atas` dianggap tujuan yang sama. Setiap tujuan memiliki label kanonis eksak: `/katalog`=`Katalog`, `/artikel`=`Artikel`, `/tentang`=`Tentang`, `/kontak`=`Kontak`, `/kebijakan-privasi`=`Kebijakan Privasi`, `/syarat-layanan`=`Syarat Layanan`.
- Format rating dan i18n: teks terlihat memakai desimal lokal id-ID satu angka koma dengan pembulatan half-up (contoh `4,5`, bukan `4,50`), bentuk singular `1 ulasan` vs plural `N ulasan`; `aria-label` kontainer mencerminkan teks yang sama (`Peringkat 4,5 dari 5, 120 ulasan`). Simbol `★` visual wajib `aria-hidden="true"`. Nilai diumumkan tepat satu kali.
- Aturan keputusan panah: allowlist bermakna = pagination next/prev, tautan kartu `Baca Selengkapnya`, tautan antar-halaman/antar-bagian dengan label navigasi eksplisit. Di luar allowlist = dekoratif dan wajib dihapus (hiasan heading, bullet daftar, label non-interaktif). Setiap baris inventaris wajib mencantumkan alasan merujuk allowlist. Penempatan LTR trailing, RTL leading mirrored.
- Salinan offline sticky checkout: `Anda offline. Periksa koneksi lalu coba lagi.`

### Requirement 1 — Kontras Teks Hero Utama dan Hero Notes di Atas Foto Gelap (Tinggi)

**User Story:** As a pengunjung, I want teks hero utama dan hero notes terbaca jelas di atas foto latar gelap, so that saya memahami headline tanpa kesulitan visual.

#### Acceptance Criteria

1. WHEN teks hero utama dan hero notes dirender pada hasil akhir THEN HEADLINE dengan ukuran render aktual memenuhi ambang berbasis ukuran yaitu ≥24px atau ≥18,66px bold SHALL memenuhi ≥3:1 sedangkan HEADLINE di bawah ukuran tersebut SHALL memenuhi ≥4,5:1, dan subcopy serta CTA SHALL memenuhi ≥4,5:1.
2. WHEN pengukuran dilakukan memakai Colour Contrast Analyser dan axe DevTools pada viewport 375px dan 1280px, pada tema terang dan tema gelap netral yang didukung, terhadap HEADLINE, subcopy, CTA pada kedua hero, memakai tiga titik sampel Glosarium dan fixture terang `#FAF7F2` serta fixture gelap `#171310` THEN semua sampel SHALL lolos ambang AC1, dengan bukti skor dilampirkan pada `docs/audit/contrast-hero.md`.
3. WHERE foto latar hero utama atau hero notes diganti dengan aset apa pun THEN overlay berbasis token `--overlay-scrim-default` di `src/app/globals.css` SHALL diterapkan otomatis tanpa hardcode per-aset.
4. WHEN aset pengganti yang lebih terang daripada fixture terang `#FAF7F2` menyebabkan rasio pada titik sampel AC2 berada di bawah ambang AC1 THEN sistem SHALL menerapkan varian `--overlay-scrim-strong` hingga ambang terpenuhi, dan hasil uji sebelum perbaikan SHALL dinyatakan gagal.

### Requirement 2 — Tombol Sticky Checkout Mobile Berfungsi (Tinggi)

**User Story:** As a pembeli mobile, I want tombol sticky checkout selalu bisa diklik, so that saya dapat melanjutkan ke pembayaran tanpa hambatan.

#### Acceptance Criteria

1. WHEN pengguna mengetuk tombol sticky checkout pada viewport ≤768px dengan keranjang berisi dan koneksi online dan tanpa modal terbuka THEN aplikasi SHALL menavigasi ke `/checkout`, mengatur `aria-busy="true"` pada tombol selama navigasi, dan mengumumkan `Menuju pembayaran…` melalui live region `aria-live="polite"` terpisah dari tombol.
2. WHILE tombol sticky checkout dirender pada mobile THEN tombol SHALL memakai token `--z-sticky-checkout` di atas konten dan bottom-nav dan di bawah toast kritikal dan dialog modal terbuka, memiliki `pb-[env(safe-area-inset-bottom)]`, dan area ketuk SHALL tidak tertutup overlay apa pun kecuali dialog modal terbuka, diverifikasi pada emulator iPhone notch dan Android nav bar.
3. WHILE keranjang kosong atau checkout tidak tersedia THEN tombol sticky SHALL tetap terlihat dalam status disabled memakai atribut `disabled` plus `aria-disabled="true"` plus `aria-busy="false"`, mempertahankan kontras disabled terbaca, dan SHALL tidak memicu navigasi pada aktivasi apa pun.
4. WHEN pengguna mengetuk ganda tombol sticky checkout dalam 500ms pada kondisi online dengan keranjang berisi dan tanpa modal terbuka THEN sistem SHALL menghasilkan tepat satu navigasi ke `/checkout` dan SHALL mengabaikan ketukan kedua selama navigasi berlangsung.
5. WHEN pengguna mengetuk tombol sticky checkout pada kondisi offline THEN sistem SHALL menahan navigasi dan SHALL menampilkan pesan `Anda offline. Periksa koneksi lalu coba lagi.` yang terlihat dan terbaca screen reader melalui live region polite.
6. WHEN ketukan terjadi pada kondisi online sementara update keranjang masih berjalan THEN sistem SHALL mengabaikan navigasi, SHALL mempertahankan tombol dalam status sibuk memakai `disabled` plus `aria-busy="true"` plus pengumuman `Memproses pembayaran…`, dan SHALL menahan navigasi hingga update settle tanpa antrean navigasi tertunda.
7. WHEN update keranjang settle dengan keranjang kosong setelah ketukan yang ditahan pada AC6 THEN sistem SHALL tetap menahan navigasi ke `/checkout`, SHALL mereset status sibuk ke status AC3, dan SHALL tidak menavigasi ke `/checkout?empty=1`.
8. WHEN koneksi berubah menjadi offline selama status sibuk AC6 THEN sistem SHALL membatalkan navigasi tertunda, SHALL menampilkan salinan offline AC5, dan SHALL mereset status sibuk setelah settle.

### Requirement 3 — Dropdown Navigasi Parfum Aksesibel Keyboard dan Sentuh (Tinggi)

**User Story:** As a pengguna keyboard dan layar sentuh, I want dropdown Parfum dapat dibuka tanpa hover-only, so that saya dapat menavigasi kategori parfum secara setara.

#### Acceptance Criteria

1. WHEN pengguna mengaktifkan pemicu dropdown Parfum melalui Enter, Space, klik, atau ketuk THEN daftar dropdown SHALL beralih terbuka/tertutup sebagai disclosure dan `aria-expanded` pada pemicu SHALL mencerminkan status aktual.
2. WHILE daftar dropdown terbuka THEN Tab dan Shift-Tab SHALL berpindah natural melewati setiap item tanpa perangkap, Escape SHALL menutup daftar dan mengembalikan fokus ke pemicu, dan klik di luar daftar SHALL menutup daftar.
3. WHEN pengguna mengetuk pemicu dropdown pada perangkat sentuh termasuk iPadOS hover+tap THEN menu SHALL beralih terbuka/tertutup tanpa memerlukan hover, dan hover desktop SHALL tidak menjadi satu-satunya cara membuka dengan jalur keyboard/sentuh AC1 tetap utama.
4. WHERE dropdown Parfum dirender THEN pemicu SHALL memakai `aria-expanded` plus `aria-controls` menunjuk ke id daftar, pembungkus SHALL memakai semantik `nav` berlabel plus `ul`/`li` dengan tautan, pola `role="menu"`/`role="menuitem"` plus roving tabindex yang memblokir Tab SHALL tidak dipakai, dan tombol ArrowDown/ArrowUp/Home/End SHALL tidak memindahkan fokus dan SHALL tidak menggantikan urutan Tab natural serta perilaku Escape AC2.
5. WHEN status dropdown berubah terbuka/tertutup THEN perubahan SHALL diumumkan screen reader melalui `aria-expanded` plus live region polite, dan pemicu SHALL menampilkan indikator focus-visible memakai token fokus Requirement 9 pada navigasi Tab.
6. WHEN Escape menutup daftar THEN fokus SHALL kembali ke pemicu secara deterministik dan SHALL tetap terlihat dengan indikator focus-visible.

### Requirement 4 — Dukungan prefers-reduced-motion (Tinggi)

**User Story:** As a pengguna sensitif gerak, I want animasi/transisi dihormati saat prefers-reduced-motion aktif, so that saya tidak mengalami ketidaknyamanan.

#### Acceptance Criteria

1. WHEN sistem operasi mengaktifkan `prefers-reduced-motion: reduce` THEN aplikasi SHALL menonaktifkan animasi non-esensial yang terdaftar pada inventaris baseline `docs/audit/animations-baseline.md` dari `main@SHA` sebelum perubahan mencakup hero, hover, dropdown, marquee, toast, modal, carousel, spinner berulang, shimmer skeleton, melalui media query bertarget per komponen plus `useReducedMotion` dari `framer-motion` untuk animasi JS.
2. WHILE `prefers-reduced-motion` aktif THEN konten, navigasi, dan dropdown SHALL tetap dapat digunakan penuh tanpa bergantung pada efek gerak, dan indikator esensial SHALL ditampilkan sebagai padanan statis tanpa gerak memakai token `--motion-static` durasi 0ms.
3. WHEN preferensi diperiksa dengan emulasi `prefers-reduced-motion` di Chrome DevTools Rendering pada setiap permukaan inventaris baseline THEN tidak ada animasi berulang otomatis non-esensial SHALL berjalan terus-menerus, skeleton shimmer SHALL dirender sebagai blok statis tanpa shimmer, dan spinner Requirement 11 SHALL menampilkan padanan statisnya.
4. WHERE stylesheet global didefinisikan THEN selektor global `* { animation: none !important; transition: none !important; }` SHALL tidak dipakai dan penonaktifan SHALL dilakukan per token/komponen memakai media query reduce plus `--motion-static`.

### Requirement 5 — Tap Target Filter Minimal 44px (Sedang)

**User Story:** As a pengguna mobile, I want kontrol filter mudah diketuk, so that saya tidak salah tekan saat memfilter katalog.

#### Acceptance Criteria

1. WHEN kontrol filter chip, checkbox, tombol hapus, pagination filter dirender pada viewport ≤768px THEN setiap target SHALL mencapai area ketuk efektif minimal 44x44px melalui salah satu teknik Glosarium yang didokumentasikan per kontrol pada tiket.
2. WHEN jarak antar target filter diukur pada 320px, 375px, dan 414px THEN ruang edge-to-edge antar area ketuk efektif SHALL minimal 8px dan SHALL mencegah aktivasi tumpang tindih.
3. WHERE filter berada dalam grup rapat dengan visual ringkas memakai teknik `::before`/padding THEN area ketuk tak terlihat SHALL memenuhi 44x44px terhitung, diverifikasi via `getComputedStyle(::before)` width/height plus uji hit manual untuk teknik (c) dan via `getBoundingClientRect` ≥44px untuk teknik (a)/(b), ditambah ruler overlay 44x44px dan tap test manual pada 320px, 375px, dan 414px.

### Requirement 6 — Select Memiliki Indikator Chevron (Sedang)

**User Story:** As a pengguna formulir, I want setiap select menampilkan chevron yang jelas, so that saya mengenali bahwa kontrol tersebut dapat dibuka.

#### Acceptance Criteria

1. WHERE select native `<select>` varian sortir, filter, formulir native digunakan THEN sistem SHALL menampilkan ikon chevron statis tanpa rotasi memakai token `--spacing-select-icon-offset` dan `--spacing-select-icon-padding` pada `src/app/globals.css` dengan `appearance: none` dan ruang ikon tanpa terpotong, dan perilaku buka/tutup klik, sentuh, keyboard native SHALL tetap berfungsi.
2. WHERE select kustom headless digunakan THEN perilaku buka/tutup klik, sentuh, Enter, Space, ArrowDown, ArrowUp, Home, End, type-ahead satu karakter, Tab menutup, Escape menutup SHALL berfungsi sesuai pola WAI-ARIA Listbox tanpa roving yang memblokir Tab, dan chevron SHALL berotasi 180deg pada status terbuka dan kembali pada status tertutup tunduk pada AC4.
3. WHEN select dalam status default, disabled, error ditampilkan THEN chevron SHALL tetap terlihat konsisten mengikuti opacity dan border error kontrol tanpa menyesatkan status, dengan kontras chevron terhadap latar permukaan field yang berdampingan minimal 3:1 diverifikasi CCA.
4. WHEN `prefers-reduced-motion: reduce` aktif pada varian kustom THEN rotasi chevron SHALL dirender sebagai perubahan instan tanpa animasi dan SHALL tetap menunjukkan status terbuka/tertutup benar.

### Requirement 7 — Menghilangkan Shadow Teal di Luar Sistem Monokrom (Sedang)

**User Story:** As a pemilik merek, I want seluruh shadow mengikuti sistem monokrom, so that identitas visual tetap konsisten.

#### Acceptance Criteria

1. WHEN seluruh halaman dipindai memakai lapis-1 `rg -i -N "teal|cyan|aqua|#14b8a6|#0d9488|#2dd4bf|#5eead4|var\(--teal|shadow-teal|shadow-cyan|teal-|cyan-"` termasuk nama token baru mengandung teal/cyan/aqua plus visual regression THEN hasil lapis-1 SHALL nol dan tidak ada shadow bernuansa teal/warna SHALL tersisa pada komponen, kartu, tombol, atau dropdown.
2. WHEN komponen yang sebelumnya memakai shadow teal diperiksa THEN sistem SHALL hanya memakai token `--shadow-sm`, `--shadow-md`, `--shadow-lg`, `--shadow-card` yang memenuhi definisi netral Glosarium.
3. WHERE shadow kustom masih dibutuhkan THEN nilai SHALL didefinisikan sebagai token netral baru di `src/app/globals.css` yang memenuhi konjungsi chroma/saturasi rendah DAN lolos reviu hue Glosarium, SHALL lolos reviu lapis-2 atas `oklch(`/`hsl(`/`rgb(`/`rgba(` termasuk pola tanpa string teal seperti `oklch(0.7 0.12 180)`, dan setiap nilai dengan chroma >0,02 atau saturasi >5% SHALL dinyatakan gagal terlepas dari hue.

### Requirement 8 — Status Error Fetch dengan Token Danger dan Tombol Retry (Sedang)

**User Story:** As a pengguna katalog, I want kegagalan pemuatan data dijelaskan dengan jelas dan dapat dicoba ulang, so that saya tidak terjebak pada layar kosong.

#### Acceptance Criteria

1. WHEN pemuatan katalog, artikel, ulasan gagal pada kategori offline, timeout, 5xx THEN tampilan error SHALL memakai token danger Glosarium plus `role="alert"` plus salinan eksak per kategori yaitu offline `Anda offline. Periksa koneksi lalu coba lagi.`, timeout `Permintaan habis waktu setelah 15 detik. Coba lagi.`, 5xx `Terjadi galat server. Coba lagi nanti.`.
2. WHEN pemuatan berhasil dengan nol hasil THEN tampilan SHALL memakai gaya netral tanpa token danger dan tanpa `role="alert"`, SHALL menjelaskan tidak ada hasil, dan SHALL menawarkan aksi netral atur ulang filter.
3. WHEN status error AC1 ditampilkan dan pengguna mengaktifkan retry pada `isRetrying=false` THEN sistem SHALL mengatur `isRetrying=true`, menonaktifkan tombol memakai `disabled` plus `aria-busy="true"`, mengabaikan aktivasi paralel selama `isRetrying=true`, memicu ulang permintaan data sama, dan SHALL mereset `isRetrying=false` plus mengaktifkan ulang tombol pada settle atau timeout 15 detik; pada unmount selama `isRetrying=true` sistem SHALL membatalkan permintaan dan menahan update status setelah unmount.
4. WHEN permintaan ulang berhasil THEN tampilan error SHALL digantikan data benar tanpa reload halaman penuh.
5. WHEN permintaan ulang gagal THEN tampilan error kategori baru dengan salinan eksak AC1 SHALL tetap ditampilkan dengan tombol retry aktif kembali setelah settle, tanpa loop otomatis, tanpa layar kosong, dan tanpa retry otomatis pada event online; retry berikutnya SHALL memerlukan aktivasi eksplisit.
6. WHEN koneksi pulih pada detik ke-14 selama retry berjalan THEN sistem SHALL menunggu settle/timeout 15 detik yang sama tanpa mereset timer dan hasil SHALL mengikuti kategori akhir aktual timeout atau sukses, bukan kategori offline awal.

### Requirement 9 — Focus Indicator Kuat di Luar Komponen Button (Sedang)

**User Story:** As a pengguna keyboard, I want indikator fokus terlihat pada semua kontrol interaktif, so that saya selalu tahu posisi fokus saya.

#### Acceptance Criteria

1. WHEN pengguna menavigasi dengan Tab THEN tautan, input, select, chip filter, item menu, kontrol kustom di luar Button SHALL menampilkan indikator `:focus-visible` `outline: 2px solid <token>; outline-offset: 2px` memakai token per permukaan yaitu `--color-focus-ring-light` pada permukaan terang dan `--color-focus-ring-dark` pada permukaan gelap termasuk hero overlay gelap pada tema terang, dengan kontras 3:1 terhadap latar berdampingan diverifikasi CCA.
2. WHERE fokus berpindah ke dropdown disclosure Requirement 3, dialog modal, konten dinamis THEN urutan fokus SHALL logis dan fokus SHALL tidak hilang; trap fokus SHALL hanya berlaku pada dialog modal hingga dialog ditutup dan dropdown non-modal SHALL mengikuti Tab natural dan Escape AC2 Requirement 3.
3. WHEN dialog modal ditutup THEN fokus SHALL kembali ke pemicu pembuka secara deterministik.
4. WHEN gaya fokus diperiksa pada tema terang dan tema gelap netral yang didukung, pada permukaan terang dan gelap THEN indikator SHALL tetap terlihat 3:1 pada semua permukaan diverifikasi CCA pada latar berdampingan plus axe plus inspeksi Tab manual; `currentColor` SHALL tidak dipakai sebagai warna outline.

### Requirement 10 — Mengurangi Penggunaan Panah → Berlebihan (Sedang)

**User Story:** As a pembaca, I want ikon panah hanya dipakai untuk aksi navigasi yang bermakna, so that tampilan tidak berisik dan hierarki tetap jelas.

#### Acceptance Criteria

1. WHEN daftar tautan, tombol, heading yang memakai panah diaudit memakai pola exhaustive `rg -n "→|ArrowRight|Arrow_Right|&rarr;|\\u2192|\\\\u2192|ChevronRight" src` plus inspeksi visual THEN setiap temuan SHALL dicatat pada inventaris `docs/audit/arrows.md` kolom file:baris plus tangkapan plus disposisi bermakna/dekoratif merujuk allowlist Glosarium plus alasan, dan panah dekoratif SHALL dihapus sesuai inventaris.
2. WHERE panah dipertahankan untuk navigasi antar-halaman, antar-bagian, lanjut baca sesuai kolom disposisi inventaris THEN penggunaan SHALL konsisten trailing pada LTR memakai Lucide `ArrowRight` 16px dengan label menyertai, dan pada RTL SHALL memakai posisi leading mirrored memakai `ArrowLeft` 16px dengan label sama.
3. WHERE panah dihapus THEN label dan affordance tautan/tombol SHALL tetap jelas melalui teks, underline, atau gaya Button tanpa bergantung pada panah tersebut, diverifikasi visual dan axe DevTools.

### Requirement 11 — Status Loading Button dengan Spinner dan Pengumuman (Rendah)

**User Story:** As a pengguna formulir, I want status loading tombol diumumkan dengan jelas, so that saya tahu aksi sedang diproses dan tidak menekan ganda.

#### Acceptance Criteria

1. WHEN komponen `<Button />` dalam status loading dengan prop `isLoading` THEN sistem SHALL menampilkan spinner visual dengan `aria-hidden="true"`, mengatur `disabled=true` dan `aria-busy="true"` pada tombol, dan SHALL mengumumkan teks eksak `Memproses…` satu kali melalui satu kontainer live region `aria-live="polite" aria-atomic="true"` terpisah dari tombol tanpa live region ganda pada tombol.
2. WHILE status loading aktif THEN tombol SHALL menolak aktivasi ganda dan SHALL mempertahankan ukuran layout melalui lebar-minimum atau reservasi spinner tetap dengan pergeseran maksimal 2px lebar/tinggi, diverifikasi pada viewport 375px dan 1280px.
3. WHEN `prefers-reduced-motion: reduce` aktif selama status loading THEN spinner SHALL dirender sebagai indikator statis tanpa putaran plus teks status terlihat, kontainer status SHALL memakai `role="status"` dengan `aria-busy="true"` tetap pada tombol, dan pengumuman AC1 SHALL tetap berfungsi satu kali.

### Requirement 12 — Footer Tanpa Duplikasi Tautan (Rendah)

**User Story:** As a pengunjung, I want footer rapi tanpa tautan ganda, so that saya menavigasi dengan jelas.

#### Acceptance Criteria

1. WHEN footer dirender THEN setiap tujuan SHALL memiliki satu tautan kanonis yaitu `/katalog`, `/artikel`, `/tentang`, `/kontak`, `/kebijakan-privasi`, `/syarat-layanan`, dan duplikasi `href` setelah normalisasi kanonis Glosarium SHALL tidak muncul, diverifikasi query DOM `footer a[href]` plus skrip normalisasi dengan output dilampirkan pada `docs/audit/footer-urls.md`.
2. WHILE footer ditampilkan pada viewport 375px dan 1280px THEN struktur tautan kanonis SHALL konsisten dan terbaca screen reader dengan label kanonis eksak per tujuan yaitu `Katalog`, `Artikel`, `Tentang`, `Kontak`, `Kebijakan Privasi`, `Syarat Layanan`, dan label alternatif seperti `Shop` untuk `/katalog` SHALL diganti label kanonis.

### Requirement 13 — Emoji Saffron/Sandalwood Diganti Netral Akurat (Rendah)

**User Story:** As a pembaca katalog, I want deskripsi Saffron/Sandalwood akurat tanpa emoji menyesatkan, so that saya tidak salah memahami bahan.

#### Acceptance Criteria

1. WHEN konten Saffron dan Sandalwood ditampilkan THEN emoji lama SHALL tidak muncul dan SHALL diganti memakai pemetaan tetap yaitu U+1F33C menjadi teks `Saffron`, U+1FAB5 menjadi teks `Sandalwood`, U+1F33F menjadi ikon Lucide Leaf `aria-hidden` plus teks `Herbal`, U+1F9EA menjadi teks `Konsentrat` plus ikon Lucide FlaskConical `aria-hidden`.
2. WHILE konten pengganti dibaca screen reader THEN ikon Leaf/FlaskConical SHALL memakai `aria-hidden="true"` dengan teks terlihat eksak id-ID di sebelahnya yaitu `Saffron`, `Sandalwood`, `Herbal`, `Konsentrat`, diverifikasi NVDA/VoiceOver.
3. WHEN basis kode dipindai untuk emoji THEN pola `rg -n "🌼|🪵|🌿|🧪|\\u\{1F33C\}|\\u\{1FAB5\}|\\u\{1F33F\}|\\u\{1F9EA\}|1F33C|1F33F"` plus pencarian `alt`/`src` image mengandung `emoji` SHALL nol hasil di seluruh repo, dengan bukti dilampirkan.

### Requirement 14 — Tombol Clear Filter dengan Label Aksesibel (Rendah)

**User Story:** As a pengguna katalog, I want tombol hapus filter mudah ditemukan dan jelas, so that saya dapat mengatur ulang pencarian dengan cepat.

#### Acceptance Criteria

1. WHEN filter aktif dan tombol clear filter tersedia THEN tombol tersebut SHALL memiliki teks terlihat atau `aria-label="Hapus semua filter"` yang jelas dan kontras minimal 4,5:1.
2. WHEN tombol clear filter diaktifkan melalui klik, sentuh, Enter, Space THEN sistem SHALL menghapus seluruh filter aktif, mengatur ulang daftar hasil, dan memindahkan fokus ke heading hasil dengan `id="hasil-katalog"` dan `tabindex="-1"` secara deterministik.
3. WHEN tidak ada filter aktif THEN tombol clear filter SHALL disembunyikan memakai `display: none` keluar dari urutan Tab dan SHALL tidak dirender sebagai tombol disabled yang membingungkan.

### Requirement 15 — Hapus Dead-Code Glass-Card dan Keyframes Tak Terpakai (Rendah)

**User Story:** As a pengembang, I want kode mati visual dibersihkan, so that basis kode tetap ramping tanpa regresi tampilan.

#### Acceptance Criteria

1. WHEN basis kode dipindai memakai `rg -n "glass-card|glass.*card"` plus `rg -n "glass\" *\+|' *\+ *\"glass|\+ *\"-card\""` untuk konkatenasi plus `rg -n "@keyframes|float|shimmer-teal|glow-teal"` plus `rg -n "@import.*globals|globals\.css"` di seluruh repo THEN definisi `.glass-card`, keyframes tak terpakai di `src/app/globals.css`, seluruh pemakaian `className`/`class:list` termasuk konkatenasi dinamis, dan impor terkait SHALL dihapus hingga query nol hasil, dengan bukti output dilampirkan.
2. WHILE dead-code dihapus THEN `npm run lint`, `tsc --noEmit`, dan `npm run build` SHALL lolos dan perbandingan visual halaman terdampak memakai pixelmatch SHALL menunjukkan diff ≤0,1% piksel.

### Requirement 16 — Rating Tidak Hanya Mengandalkan Warna (Rendah)

**User Story:** As a pengguna buta warna dan screen reader, I want informasi rating dapat dipersepsi tanpa warna, so that saya memahami kualitas produk secara setara.

#### Acceptance Criteria

1. WHEN peringkat ditampilkan THEN kontainer rating SHALL memiliki `aria-label` yang mencerminkan nilai dan jumlah ulasan contoh `Peringkat 4,5 dari 5, 120 ulasan`, simbol `★` visual SHALL memiliki `aria-hidden="true"`, dan teks terlihat SHALL menyertakan nilai satu desimal koma dengan pembulatan half-up beserta jumlah ulasan dengan bentuk singular/plural benar contoh `4,5 (120 ulasan)` tanpa bentuk `4,50` dan `1 ulasan` untuk tunggal.
2. WHILE rating dibaca screen reader atau dilihat tanpa warna grayscale THEN nilai dan jumlah ulasan SHALL tetap dapat dipersepsi dan dibaca tepat satu kali tanpa pengumuman ganda, diverifikasi emulasi grayscale plus axe plus NVDA/VoiceOver manual memakai teks eksak AC1.
