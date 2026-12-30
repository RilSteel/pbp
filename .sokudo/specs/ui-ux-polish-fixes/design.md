# Design Document

## Overview

Dokumen ini merancang perbaikan UI/UX Fhreiz Fragrance untuk 16 tiket diskrit: 4 Tinggi (hero kontras, sticky checkout, dropdown Parfum, reduced-motion), 6 Sedang (tap target filter, chevron select, shadow monokrom, error fetch plus retry, focus indicator, panah), 6 Rendah (loading Button, footer dedup, emoji Saffron dan Sandalwood, clear filter, dead-code glass-card, rating non-warna).

Prinsip perancangan:

- Tanpa redesign visual besar. Semua perubahan memakai sistem monokrom netral dan komponen Button yang ada di `src/components/ui/Button.tsx`.
- Token normatif tunggal di `src/app/globals.css` sesuai tabel nilai final pada bagian Architecture dan Data Models. Frasa non-normatif sebelumnya sudah dihapus dan diganti nilai final yang dapat di `rg` dan di pixelmatch.
- Kontras bersifat outcome-based: rasio final yang diukur (4,5 banding 1 normal, 3 banding 1 teks besar dan ikon UI) pada hasil render akhir dengan overlay final, bukan implementasi tertentu.
- Setiap tiket gated oleh bukti alat pada `docs/audit/` dan Definition of Done yang terikat artefak per tiket. Tanpa artefak pada path yang ditentukan, tiket belum done dan CI menahan merge.
- Artefak verifikasi wajib: `docs/audit/contrast-hero.md`, `docs/audit/animations-baseline.md`, `docs/audit/arrows.md`, `docs/audit/footer-urls.md`, `docs/audit/baseline-<tiket>.md` per tiket plus `docs/audit/baseline.md` agregat append-only.
- Cakupan file normatif: setiap tiket hanya boleh menyentuh file pada tabel mapping tiket ke file di Architecture. CI menggagalkan PR yang menyentuh file di luar mapping tiket tersebut.
- Eksekusi batch: tiket dikelompokkan menjadi Batch H (1-4), Batch M1 (5-7), Batch M2 (8-10), Batch L (11-16). Setiap batch memiliki gate `rg` token terlarang dan pixelmatch sendiri agar blast radius terbatas.

## Architecture

Lapisan terdiri dari token CSS global, komponen presentasional, state UI lokal, layanan data, dan artefak audit. Tidak ada perubahan skema database. Semua mutasi visual melewati token agar pemindaian `rg` dan visual regression deterministik.

```mermaid
flowchart TD
    A["Token Global"] --> B["Komponen UI"]
    B --> C["State Lokal"]
    C --> D["Layanan Data"]
    D --> B
    B --> E["Hasil Render Akhir"]
    E --> F["Verifikasi Alat"]
    F -- "lolos" --> G["Done"]
    F -- "gagal" --> B
```

Deskripsi alir: `A` adalah `src/app/globals.css` berisi scrim, shadow, danger, fokus, spasi select, z, motion sesuai tabel normatif di bawah. `B` adalah komponen pada tabel mapping di bawah. `C` adalah state mesin kecil yaitu sibuk checkout, buka dropdown, retry, loading. `D` adalah fetch katalog dan artikel dan ulasan dengan AbortController. `E` adalah DOM akhir dengan overlay final. `F` adalah CCA, axe, Lighthouse, `rg`, emulator viewport, NVDA dan VoiceOver, pixelmatch.

### Token normatif final di `src/app/globals.css`

Tabel ini normatif. Nilai di bawah adalah source of truth. Test `rg` dan pixelmatch mengacu pada nama dan nilai ini.

| Kelompok | Token | Nilai final | Satuan dan contoh |
|---|---|---|---|
| Scrim | `--overlay-scrim-default` | `linear-gradient(to top, rgba(0,0,0,0.62) 0%, rgba(0,0,0,0.28) 100%)` | rgba alpha 0 sampai 1, dipakai semua hero secara bawaan |
| Scrim | `--overlay-scrim-strong` | `linear-gradient(to top, rgba(0,0,0,0.78) 0%, rgba(0,0,0,0.42) 100%)` | rgba, dipakai saat aset lebih terang dari fixture terang |
| Shadow | `--shadow-sm` | `0 1px 2px oklch(0% 0 0 / 0.08)` | oklch lightness 0 persen chroma 0, offset px |
| Shadow | `--shadow-md` | `0 2px 8px oklch(0% 0 0 / 0.12)` | oklch netral |
| Shadow | `--shadow-lg` | `0 8px 24px oklch(0% 0 0 / 0.16)` | oklch netral |
| Shadow | `--shadow-card` | `0 4px 16px oklch(0% 0 0 / 0.10)` | oklch netral |
| Danger | `--danger-bg` | `oklch(0.55 0.18 25 / 1)` | oklch hue sekitar 25 |
| Danger | `--danger-text` | `oklch(0.48 0.17 25 / 1)` | oklch teks di atas permukaan terang |
| Danger | `--danger-border` | `oklch(0.55 0.18 25 / 0.55)` | oklch border |
| Danger | `--danger-hover` | `oklch(0.50 0.18 25 / 1)` | oklch hover |
| Fokus | `--focus-ring-light` | `oklch(0.97 0 0 / 1)` | oklch untuk permukaan gelap |
| Fokus | `--focus-ring-dark` | `oklch(0.28 0 0 / 1)` | oklch untuk permukaan terang |
| Select | `--spacing-select-icon-offset` | `12px` | px dari tepi kanan field |
| Select | `--spacing-select-icon-padding` | `36px` | px ruang kanan teks agar tidak terpotong ikon |
| Stacking | `--z-bottom-nav` | `30` | unitless, paling bawah |
| Stacking | `--z-sticky-checkout` | `40` | unitless |
| Stacking | `--z-toast` | `50` | unitless |
| Stacking | `--z-modal` | `60` | unitless, paling atas |
| Gerak | `--motion-static` | `0ms` | ms, durasi nol untuk padanan statis |

Tidak ada angka z hardcoded di komponen. Tidak ada contoh non-normatif. Semua komponen memakai token di atas langsung.

### Mapping tiket ke file target (normatif, dicek CI)

Tabel ini normatif dan mengikat scope. Setiap PR tiket hanya boleh mengubah file pada baris tiketnya plus artefak auditnya. Job CI membandingkan daftar file ubahan PR terhadap tabel ini memakai `rg --files` dan daftar `git diff --name-only`; file di luar baris dinyatakan gagal scope.

| Tiket | File target yang diizinkan |
|---|---|
| 1 Hero kontras | `src/app/globals.css`, `src/components/home/Hero.tsx`, `src/components/notes/NotesHero.tsx`, `src/app/page.tsx`, `src/app/notes/page.tsx` |
| 2 Sticky checkout | `src/app/globals.css`, `src/components/cart/StickyCheckout.tsx`, `src/app/keranjang/page.tsx` |
| 3 Dropdown Parfum | `src/components/parfum/ParfumDropdown.tsx`, `src/components/layout/Nav.tsx`, `src/app/layout.tsx` |
| 4 Reduced motion | `src/app/globals.css`, file yang terdaftar pada `docs/audit/animations-baseline.md` saja, `src/lib/motion.ts` |
| 5 Tap target filter | `src/components/parfum/FilterChips.tsx`, `src/components/parfum/FilterPanel.tsx`, `src/components/parfum/Pagination.tsx` |
| 6 Select chevron | `src/app/globals.css`, `src/components/ui/Select.tsx`, `src/components/parfum/SortSelect.tsx` |
| 7 Shadow monokrom | `src/app/globals.css`, file yang terdaftar pada checklist lapis dua saja |
| 8 Error fetch retry | `src/components/parfum/CatalogError.tsx`, `src/lib/parfum-service.ts`, `src/lib/artikel-service.ts` |
| 9 Focus indicator | `src/app/globals.css`, `src/lib/focus-token.ts`, `src/components/ui/Button.tsx` |
| 10 Panah | file yang terdaftar pada `docs/audit/arrows.md` saja |
| 11 Loading Button | `src/components/ui/Button.tsx`, `src/app/globals.css` |
| 12 Footer dedup | `src/components/layout/Footer.tsx`, `scripts/normalize-footer.mjs` |
| 13 Emoji | `src/components/parfum/NotesLabel.tsx`, `src/data/parfum.ts` |
| 14 Clear filter | `src/components/parfum/ClearFilter.tsx`, `src/components/parfum/FilterPanel.tsx` |
| 15 Dead-code glass | `src/app/globals.css`, file yang mengandung `glass-card` pada hasil `rg` pra-perubahan saja |
| 16 Rating | `src/components/parfum/Rating.tsx`, `src/lib/format-rating.ts` |

Aturan scope: perubahan `src/app/globals.css` hanya untuk token pada tabel normatif. Penambahan selektor baru di luar token gagal. Pengecualian scope wajib didokumentasikan pada deskripsi PR dan disetujui reviewer sebelum merge.

Skala stacking yang ditegakkan oleh token:

```mermaid
flowchart LR
    A["Bottom Nav"] -- "di bawah" --> B["Sticky Checkout"]
    B -- "di bawah" --> C["Toast Kritikal"]
    C -- "di bawah" --> D["Dialog Modal"]
```

Prose: nilai token memenuhi urutan 30 lalu 40 lalu 50 lalu 60. Sticky checkout di atas konten dan bottom-nav, di bawah toast kritikal dan modal terbuka.

Alir render hero dengan scrim otomatis:

```mermaid
flowchart TD
    A["Hero Render"] --> B{"Aset Lebih Terang"}
    B -- "tidak" --> C["Terapkan Scrim Default"]
    B -- "ya" --> D["Terapkan Scrim Strong"]
    C --> E["Ukur Tiga Titik Sampel"]
    D --> E
    E --> F{"Rasio Lolos Ambang"}
    F -- "ya" --> G["Lampirkan Bukti Kontras"]
    F -- "tidak" --> H["Nyatakan Gagal"]
```

Prose: setiap hero utama dan hero notes menerapkan overlay berbasis token secara otomatis tanpa hardcode per aset. Varian strong dipakai hingga ambang terpenuhi ketika aset lebih terang daripada fixture terang pada Glosarium Fixture. Pengukuran memakai tiga titik sampel Glosarium pada hasil akhir dengan overlay final. Detail ambang, definisi bold, prosedur alat, larangan transparansi teks, dan fixture ada pada Components bagian 1.

## Components and Interfaces

### 1. Hero Kontras (Requirement 1)

Tujuan: HEADLINE, subcopy, CTA pada hero utama dan hero notes lolos ambang berbasis ukuran render aktual.

- Token: `--overlay-scrim-default` bawaan, `--overlay-scrim-strong` untuk aset terang sesuai tabel normatif Architecture. Tidak ada warna overlay per aset.
- Definisi bold normatif: bold berarti computed `font-weight` minimal 700. Nilai 600 tidak dihitung bold untuk ambang ini. Verifikasi via `getComputedStyle(el).fontWeight` pada hasil render akhir.
- Aturan ambang berbasis ukuran aktual: HEADLINE dengan tinggi render minimal 24px memakai 3 banding 1. HEADLINE dengan tinggi minimal 18,66px dan bold memakai 3 banding 1. HEADLINE di bawah kedua batas memakai 4,5 banding 1. Subcopy dan CTA selalu 4,5 banding 1 tanpa kecuali ukuran.
- Norma opacity teks hero: teks hero (headline, subcopy, CTA) wajib opaque penuh. Dilarang `opacity` di bawah 1, dilarang `text-transparent` dengan `bg-clip-text`, dilarang gradient teks, dilarang `mix-blend-mode` pada node teks hero. Gate CI menjalankan `rg` untuk pola opacity dan bg-clip pada file mapping tiket 1 dan menggagalkan jika ditemukan pada selektor hero. Jika di masa depan varian transparan dibutuhkan, tiket baru wajib mendefinisikan metode ukur terpisah (compositing alpha terhadap scrim final) sebelum implementasi; sampai saat itu varian tersebut dinyatakan gagal.
- Prosedur alat normatif: gate utama adalah aturan `color-contrast` axe pada DOM akhir dengan overlay final. Cross-check manual memakai CCA pada screenshot PNG 2x: pipet tiga titik sampel per elemen teks, hitung rasio terendah di CCA, nilai terendah wajib lolos. Jika axe dan CCA berbeda, CCA menang dan tiket dinyatakan gagal. Karena teks dijamin opaque oleh norma di atas, pipet CCA deterministik terhadap scrim final.
- Tiga titik sampel normatif: titik 1 tengah kotak teks, titik 2 piksel paling terang di bawah teks dalam bounding box teks, titik 3 piksel paling gelap di bawah teks dalam bounding box teks. Sampling dilakukan pada screenshot akhir 375px dan 1280px, bukan pada file aset mentah.
- Fixture normatif per aset: fixture terang adalah `hero-utama-terang.jpg` dan `hero-notes-terang.jpg`. Fixture gelap adalah `hero-utama-gelap.jpg` dan `hero-notes-gelap.jpg`. Setiap hero diuji pada kedua fixture, kedua viewport 375px dan 1280px, dan kedua tema terang dan gelap netral yang didukung. Total minimal 8 kombinasi per elemen teks.
- Interface CSS:

```mermaid
flowchart TD
    A["Hero Section"] --> B["Media Latar"]
    A --> C["Lapisan Scrim Token"]
    C --> D["Headline"]
    C --> E["Subcopy"]
    C --> F["Tombol CTA"]
```

- Perilaku ganti aset: ketika foto diganti maka overlay token diterapkan otomatis. Tidak ada prop per-aset untuk warna overlay.
- Bukti: skor CCA dan axe pada `docs/audit/contrast-hero.md` dengan tangkapan terang plus gelap, memuat computed font-weight dan ukuran px aktual per elemen, plus output `rg` opacity dan bg-clip nol hasil pada selektor hero.

### 2. Sticky Checkout Mobile (Requirement 2)

Tujuan: tombol selalu bisa diketuk pada viewport kecil, satu navigasi, aman offline dan saat update keranjang berjalan.

Model state normatif terdiri dari 5 state, sama dengan `StickyCheckoutState` pada Data Models: `idle`, `navigating`, `busy-update`, `disabled-empty`, `blocked-offline`.

```mermaid
stateDiagram-v2
    [*] --> Idle
    Idle --> Navigating : ketuk valid
    Idle --> DisabledEmpty : kosong
    Idle --> BlockedOffline : offline
    Idle --> BusyUpdate : update mulai
    BusyUpdate --> Idle : settle berisi
    BusyUpdate --> DisabledEmpty : settle kosong
    BusyUpdate --> BlockedOffline : offline saat sibuk
    Navigating --> Idle : settle sukses
    Navigating --> DisabledEmpty : settle kosong
    Navigating --> BlockedOffline : offline saat sibuk
    BlockedOffline --> Idle : online berisi
    DisabledEmpty --> Idle : terisi
```

Prose transisi: ketuk valid mensyaratkan lebar viewport kecil, keranjang berisi, online, tanpa modal terbuka, tanpa update berjalan. Ketuk ganda dalam 500ms menghasilkan tepat satu navigasi ke rute checkout, ketukan kedua diabaikan selama `navigating`. `busy-update` menahan navigasi selama `cart update` berjalan dengan status sibuk. Settle kosong tetap menahan navigasi dan tidak memakai query empty. Offline saat sibuk membatalkan navigasi tertunda dan menampilkan salinan offline. Aturan timer koneksi pulih mengikuti Error Handling: jika koneksi pulih pada detik ke-14 selama retry berjalan, tunggu settle atau timeout 15 detik yang sama tanpa reset timer.

- Perilaku breakpoint desktop normatif: pada viewport lebar 768px ke atas komponen tetap mounted tetapi disembunyikan murni via CSS `display none` pada breakpoint tersebut, bukan via unmount bersyarat. Tidak ada transisi state saat melewati breakpoint; state terakhir dipertahankan. Saat tersembunyi, tombol wajib `aria-hidden` true, `tabindex` negatif satu, tidak ada pengumuman live region, dan `aria-busy` tidak diumumkan hingga viewport kembali kecil. Test memverifikasi: resize ke 1024 tidak mengubah state, tidak ada panggilan navigasi, dan tidak ada teks live region baru.
- Determinisme test ketuk ganda: test ketuk ganda 500ms wajib memakai fake timer Vitest plus `userEvent` dengan `advanceTimers`, bukan `setTimeout` real. Test memajukan timer 500ms secara deterministik dan assert router hanya dipanggil sekali.

Interface:

- Navigasi sukses: menuju rute checkout, set `aria-busy` true selama navigasi, umumkan string `STICKY_NAVIGATE` satu kali via live region polite terpisah dari tombol. Saat tersembunyi desktop, live region di-pause sesuai norma breakpoint di atas.
- Atribut disabled: `disabled` plus `aria-disabled` true plus `aria-busy` false, kontras disabled terbaca, tanpa navigasi pada aktivasi apa pun.
- Status sibuk update: `disabled` plus `aria-busy` true plus pengumuman `STICKY_BUSY`, tahan navigasi hingga settle tanpa antrean.
- Salinan eksak: semua string berasal dari tabel Glosarium Salinan Eksak pada Data Models. Test assert equality persis terhadap konstanta tersebut.
- Layout: token `--z-sticky-checkout` nilai 40, padding safe-area bawah via `env safe-area-inset-bottom`, area ketuk tidak tertutup overlay kecuali modal terbuka. Verifikasi emulator iPhone notch dan Android nav bar.
- Sequence utama:

```mermaid
sequenceDiagram
    participant U as Pengguna
    participant T as Tombol Sticky
    participant K as Keranjang
    participant R as Router
    U->>T: Ketuk checkout
    T->>K: Cek isi dan update dan koneksi
    K-->>T: Berisi dan idle dan online
    T->>R: Navigasi ke checkout
    T->>U: Umumkan status navigasi
```

Sequence offline dan sibuk didokumentasikan sebagai varian dari diagram di atas dengan cabang tahan navigasi dan tampilkan salinan offline atau status sibuk hingga settle. Varian offline memakai sequence pada Error Handling.

### 3. Dropdown Navigasi Parfum (Requirement 3)

Tujuan: disclosure aksesibel keyboard dan sentuh, tanpa hover-only, tanpa pola menu aplikasi.

- Pemicu: aktivasi Enter, Space, klik, ketuk beralih terbuka dan tertutup. `aria-expanded` mencerminkan status aktual. `aria-controls` menunjuk id daftar yang unik per instance via `useId` dengan prefix `parfum-disclosure-`. Tidak ada id hardcoded yang dipakai ulang.
- Multi-instance: hanya satu dropdown boleh terbuka dalam satu `nav`. Membuka instance kedua menutup instance pertama dan memperbarui `aria-expanded` keduanya. Test membuka dua pemicu berurutan dan assert hanya satu `aria-expanded` true.
- Semantik: pembungkus `nav` berlabel plus `ul` dan `li` berisi tautan. Pola `role menu` dan `role menuitem` plus roving tabindex yang memblokir Tab dilarang. Tombol panah Home End tidak memindahkan fokus dan tidak menggantikan urutan Tab natural.
- Interaksi terbuka: Tab dan Shift-Tab natural tanpa perangkap, Escape menutup dan mengembalikan fokus ke pemicu secara deterministik dan tetap terlihat, klik di luar menutup.
- Escape saat pemicu di-unmount: jika pemicu hilang saat terbuka (navigasi atau rerender), fokus pindah ke fallback deterministik berikut secara berurutan: pertama ke pemicu sibling berikutnya dalam `nav` yang sama yang masih focusable; jika tidak ada, ke elemen `nav` berlabel terdekat dengan `tabindex` negatif satu yang ditambah sementara plus outline terlihat; heading halaman hanya dipakai sebagai tujuan baca, bukan sebagai target fokus, kecuali tidak ada elemen focusable sama sekali. Fallback `tabindex` negatif satu pada heading saja dilarang karena hilang dari urutan Tab berikutnya dan membingungkan NVDA dan VoiceOver. Fallback ini didokumentasikan per halaman dan diuji dengan unmount saat terbuka plus test tab-sequence setelah fallback: tekan Tab sekali setelah fallback dan assert fokus pindah ke elemen interaktif berikutnya yang terlihat, bukan body.
- Sentuh: termasuk iPadOS hover plus tap beralih tanpa hover. Hover desktop bukan satu-satunya cara. Test pada emulator iPadOS memastikan tap pertama membuka, tap kedua menutup, tanpa status hover lengket.
- Pengumuman: perubahan diumumkan via `aria-expanded` plus live region polite. Pemicu menampilkan indikator focus-visible memakai token Requirement 9 pada navigasi Tab. Verifikasi pengumuman ganda wajib manual NVDA dan VoiceOver, tidak cukup axe.

```mermaid
stateDiagram-v2
    [*] --> Tertutup
    Tertutup --> Terbuka : aktifkan pemicu
    Terbuka --> Tertutup : aktifkan ulang
    Terbuka --> Tertutup : Escape
    Terbuka --> Tertutup : klik di luar
    Terbuka --> Terbuka : Tab natural
```

Detail Tab natural, fallback unmount, dan aturan single-open ada pada prose di atas, bukan pada label diagram.

### 4. Reduced Motion (Requirement 4)

Tujuan: hormati preferensi kurang gerak tanpa mematikan fungsi.

- Inventaris baseline `docs/audit/animations-baseline.md` diambil dari `main` sebelum perubahan. Cakupan minimal: hero, hover, dropdown, marquee, toast, modal, skeleton, carousel, spinner, focus-ring, plus setiap keyframes dan transisi lain yang ditemukan skrip ekstraksi. Tidak ada animasi yang dikecualikan tanpa baris pada tabel baseline.
- Skrip ekstraksi normatif yang dijalankan dari root dan outputnya dilampirkan pada baseline. Baris pertama baseline wajib memuat tiga hal: hash commit `main` yang dipindai, perintah persis yang dijalankan, dan versi `rg` dari `rg --version`. Pola `rg` saja tidak diklaim exhaustive. Lapis wajib: pertama `rg` untuk `@keyframes`, `transition`, `animation`, dan `framer-motion` pada `src` dengan glob `css` dan `tsx` dan `tailwind arbitrary` yaitu pola `transition-[`; kedua `rg` untuk `motion.div`, `whileHover`, `whileTap`, `animate`, `AnimatePresence` pada `tsx`; ketiga `ast-grep` untuk prop motion pada JSX sebagai cross-check yang outputnya dilampirkan. Keterbatasan yang diakui: motion dari CSS-in-JS runtime dan class dinamis hasil konkatenasi string tidak tertangkap penuh; baris yang tidak tertangkap tetapi ditemukan manual wajib ditambah ke tabel dengan kolom sumber manual.
- Padanan statis per animasi: marquee menjadi daftar statis tanpa gerak otomatis. Skeleton shimmer menjadi blok datar tanpa kilau. Spinner menjadi indikator statis Requirement 11 plus teks status. Hover menjadi perubahan warna instan. Dropdown dan modal menjadi tampil langsung tanpa fade atau slide. Carousel autoplay mati dan navigasi panah manual tetap ada. Toast tampil langsung tanpa slide. Focus-ring berdurasi `--motion-static` 0ms.
- Penonaktifan per komponen via media query reduce plus `useReducedMotion` dari framer-motion untuk animasi JS. Selektor global bintang yang mematikan semua animasi dan transisi dengan important dilarang. Setiap komponen menonaktifkan animasinya sendiri.
- Konten, navigasi, dropdown tetap penuh tanpa bergantung gerak. Tidak ada animasi berulang otomatis non-esensial yang berjalan terus saat preferensi aktif.

```mermaid
flowchart TD
    A["Baseline Inventaris"] --> B["Tandai Non Esensial"]
    B --> C["Media Query Per Komponen"]
    C --> D["Hook Reduced Motion"]
    D --> E["Padanan Statis"]
    E --> F["Verifikasi Emulasi"]
```

Prose verifikasi: emulasi reduce di Rendering DevTools, inspeksi CSS dan JS, hook reduced motion diperiksa terhadap baseline sebelum perubahan. Setiap baris baseline memiliki kolom disposisi dan padanan statis.

### 5. Tap Target Filter 44px (Requirement 5)

- Cakupan: chip, checkbox, tombol hapus, pagination filter pada viewport kecil. File target sesuai tabel mapping Architecture.
- Pemetaan teknik normatif per kontrol: chip memakai teknik padding hingga 44 kali 44. Checkbox memakai teknik before absolut 44 kali 44 karena kotak visual kecil. Tombol hapus memakai teknik min lebar dan tinggi 44. Pagination memakai teknik min lebar dan tinggi 44. Setiap kontrol mendokumentasikan tekniknya pada komentar kode dan pada Testing Strategy. Tidak boleh menukar teknik tanpa ubah dokumentasi dan test.
- Jarak edge-to-edge antar area ketuk efektif minimal 8px pada 320px, 375px, 414px, cegah aktivasi tumpang tindih.
- Verifikasi: teknik min dan padding via `getBoundingClientRect` minimal 44. Teknik before via `getComputedStyle` pada pseudo `before` plus uji hit manual via `elementFromPoint` pada keempat sudut area 44. Ruler overlay 44 dan tap test manual pada perangkat sentuh. Untuk before yang tumpang tindih, jarak diukur antar area efektif hasil hit-test, bukan antar host visual.

### 6. Select Chevron (Requirement 6)

- Token normatif: `--spacing-select-icon-offset` 12px dan `--spacing-select-icon-padding` 36px. Nilai hardcoded kanan 3 dan padding kanan 8 dilarang dan digagalkan `rg`.
- Native sortir, filter, formulir: ikon chevron statis tanpa rotasi, ruang ikon tanpa terpotong. Reset lintas browser wajib: `appearance none` plus `background-image none` plus `background none` pada select, dan `display none` pada `::-ms-expand` untuk WebKit dan Firefox dan Edge lama. Perilaku native klik sentuh keyboard tetap berfungsi.
- Kustom headless: perilaku klik sentuh Enter Space panah bawah panah atas Home End type-ahead Tab menutup Escape menutup sesuai pola Listbox WAI-ARIA tanpa roving yang memblokir Tab. Chevron rotasi 180 derajat saat terbuka dan kembali saat tertutup. Perbedaan dengan dropdown Requirement 3 didokumentasikan: select kustom boleh memakai panah untuk navigasi opsi karena pola Listbox, sedangkan dropdown navigasi tidak boleh memakai panah untuk navigasi karena pola disclosure.
- Type-ahead normatif: buffer satu karakter dengan timeout 500ms. Ketikan dalam 500ms mengganti buffer, lewat 500ms mereset buffer. Home memindah ke opsi pertama, End ke opsi terakhir. Tab menutup daftar dan memindah fokus natural ke kontrol berikutnya.
- Status default disabled error: chevron tetap terlihat mengikuti opacity dan border error tanpa menyesatkan status, kontras chevron terhadap latar field minimal 3 banding 1 via CCA.
- Reduced motion pada varian kustom: rotasi dirender instan 0ms tanpa animasi tetapi status terbuka dan tertutup tetap benar.

### 7. Shadow Monokrom (Requirement 7)

- Lapis satu: pindai pola teal cyan aqua plus hex terkait plus token terkait plus nama token baru mengandung teal cyan aqua, wajib nol hasil termasuk visual regression. Hex terkait yang dipindai minimal mencakup nilai contoh Glosarium. Alias lama bernama teal yang sudah dimigrasi ke nilai netral wajib diganti namanya, tidak dikecualikan. Tidak ada pengecualian nama berdasarkan nilai.
- Definisi netral operasional: parse setiap shadow memakai `culori` fungsi `parseOklch` versi tercatat pada baseline, bukan `colorjs` atau konversi manual. Netral berarti chroma oklch maksimal 0,02 dengan toleransi pembulatan 0,002 (lolos hingga 0,022 tercatat sebagai lolos-batas). Normalisasi input sebelum parse: lightness persen `0%` dinormalisasi ke `0`, komponen `none` pada lightness chroma hue diperlakukan sebagai `0`. Untuk nilai hex atau rgb tanpa hsl, konversi dulu ke oklch via `culori` lalu bandingkan chroma. Nilai oklch dengan komponen chroma `none` atau `0` diperlakukan sebagai 0 dan lolos. Jalur hsl hanya alternatif dokumentasi: saturasi hsl maksimal 5 persen lolos hanya jika chroma oklch hasil konversi juga maksimal 0,02. Jika kedua jalur berbeda, jalur oklch via `culori` menang.
- Aturan gagal eksplisit: nilai dengan chroma di atas ambang gagal terlepas dari hue, termasuk merah jenuh dan teal contoh Glosarium. Hue 140 sampai 200 derajat dengan chroma di atas ambang gagal eksplisit dan dicatat sebagai pelanggaran teal.
- Hanya token `--shadow-sm`, `--shadow-md`, `--shadow-lg`, `--shadow-card` bernilai netral sesuai tabel Architecture. Shadow kustom baru hanya sebagai token netral di `src/app/globals.css`.
- Lapis dua: reviu baris per baris atas pola fungsi warna termasuk pola tanpa string teal. Checklist reviu dilampirkan: file baris, nilai mentah, hasil konversi oklch via `culori`, chroma, disposisi lolos atau gagal, nama reviewer. Setiap kenaikan bundle yang tidak didokumentasikan dilarang.

### 8. Error Fetch dan Retry (Requirement 8)

Ringkasan antarmuka di sini, mesin penuh pada Error Handling: tampilan error memakai token danger plus `role alert` plus salinan eksak per kategori offline timeout server 5xx dan 4xx. Empty-state nol hasil memakai gaya netral tanpa danger dan tanpa alert plus aksi netral atur ulang filter. Retry memakai flag `isRetrying`, tombol disabled plus busy true, abaikan aktivasi paralel, picu ulang permintaan sama, reset pada settle atau timeout 15 detik, batal pada unmount via AbortController tanpa update setelah unmount.

```mermaid
sequenceDiagram
    participant U as Pengguna
    participant V as Tampilan
    participant S as Layanan Data
    U->>V: Aktifkan retry
    V->>V: Set sibuk dan nonaktif
    V->>S: Panggil ulang permintaan
    S-->>V: Settle sukses atau gagal
    V->>U: Tampilkan data atau error
```

Detail kategori 4xx, timer tunggal dengan `useRef` cleanup, validasi `return_to` same-origin pada 401, dan peran `alert` versus `status` ada pada Error Handling dan berlaku normatif di sini.

### 9. Focus Indicator (Requirement 9)

- Di luar Button: tautan, input, select, chip filter, item menu, kontrol kustom menampilkan `outline 2px solid token` dengan `offset 2px` pada `focus-visible`.
- Fungsi pemilihan normatif `pickFocusToken`: ukur warna latar berdampingan, hitung kontras `--focus-ring-light` dan `--focus-ring-dark` terhadap latar tersebut via CCA, pilih token pertama yang mencapai 3 banding 1. Jika keduanya gagal, pakai `--focus-ring-dark` plus halo tambahan 2px memakai token berlawanan agar total mencapai ambang. Implementasi fungsi ini diuji unit dengan fixture terang, gelap, dan hero overlay gelap pada tema terang.
- Strategi SSR dan anti-flicker normatif: render server belum memiliki `getComputedStyle` latar, sehingga render awal memakai token default `--focus-ring-dark` pada tema terang dan tidak bergantung JS. Setelah hidrasi, `useLayoutEffect` mengukur latar berdampingan aktual dan menukar ke token pemenang secara sinkron sebelum paint. Alternatif yang diterima adalah CSS `light-dark()` untuk permukaan yang murni mengikuti skema tema. Test hidrasi wajib: render SSR lalu hidrasi pada fixture hero overlay gelap tema terang, assert tidak ada flicker ring (screenshot sebelum dan sesudah hidrasi identik kecuali ring yang benar) dan assert token akhir sama dengan hasil `pickFocusToken`.
- Token surface-aware: terang untuk permukaan gelap, gelap untuk permukaan terang, termasuk hero overlay gelap pada tema terang. `currentColor` dilarang sebagai warna outline dan digagalkan `rg`.
- Forced colors: pada `forced-colors active` pakai system `Highlight` untuk outline dan `CanvasText` untuk offset halo, tanpa mengandalkan token oklch. Verifikasi via emulasi forced-colors di DevTools.
- Clipping: outline di dalam `overflow hidden` hero overlay tidak boleh terpotong. Solusi normatif adalah outline plus `box-shadow` halo di dalam atau pindahkan offset ke dalam via `outline-offset` negatif yang masih terlihat. Test Tab pada CTA hero memastikan ring penuh terlihat pada screenshot.
- Urutan fokus logis ke dropdown disclosure, modal, konten dinamis tanpa fokus hilang. Trap fokus hanya pada modal hingga ditutup. Dropdown non-modal mengikuti Tab natural dan Escape Requirement 3. Fokus kembali deterministik ke pemicu saat modal ditutup.
- Verifikasi tema terang dan gelap pada permukaan terang dan gelap via CCA latar berdampingan plus axe plus Tab manual.

### 10. Panah Berlebihan (Requirement 10)

- Audit exhaustive pola panah menghasilkan `docs/audit/arrows.md` kolom file baris plus tangkapan plus disposisi bermakna atau dekoratif merujuk allowlist plus alasan. Kriteria label eksplisit: bermakna mensyaratkan ikon plus label navigasi eksplisit dengan tujuan (contoh pagination next prev, lanjut baca dengan judul kartu). Tanpa label tujuan eksplisit maka disposisi dekoratif dan wajib dihapus.
- Allowlist bermakna: pagination next dan prev, tautan kartu lanjut baca, tautan antar-halaman dan antar-bagian dengan label navigasi eksplisit. Di luar allowlist dekoratif wajib dihapus: hiasan heading, bullet daftar, label non-interaktif.
- Kategori dikecualikan dan tidak dihitung sebagai panah: breadcrumb separator, back button, chevron select Requirement 6, indikator dropdown Requirement 3. Masing-masing mengikuti spesifikasinya sendiri dan tidak masuk `arrows.md`.
- Dipertahankan: konsisten trailing pada LTR memakai ikon panah kanan 16px dengan label, RTL leading mirrored memakai ikon panah kiri 16px dengan label sama via class mirror `scaleX(-1)`. Test visual RTL memakai `dir` rtl snapshot dan assert posisi leading.
- Dihapus: label dan affordance tetap jelas via teks underline atau gaya Button, verifikasi visual dan axe.

### 11. Loading Button (Requirement 11)

- Prop: `isLoading`. Saat loading tampilkan spinner visual `aria-hidden` true, set `disabled` true dan `aria-busy` true, umumkan string `LOADING_EXACT` satu kali via satu kontainer live region terpisah dari tombol. Kontainer tersebut memakai `role status` yang secara implisit polite atomic, tanpa atribut live ganda pada tombol. Tidak ada live region kedua pada tombol atau kontainer yang sama.
- Layout stabil: lebar minimum atau reservasi spinner tetap dengan pergeseran maksimal 2px lebar dan tinggi pada 375px dan 1280px. Metode ukur normatif: `ResizeObserver` mencatat delta width dan height selama transisi idle ke loading, plus screenshot sebelum dan sesudah dibandingkan via pixel diff pada area tombol. Nilai terbesar dari kedua metode wajib maksimal 2px.
- Tolak aktivasi ganda selama loading, termasuk submit formulir via Enter saat `type submit`. Guard normatif ganda: tombol `disabled` plus guard `onSubmit` yang mengembalikan awal jika `isLoading` true. Test menekan Enter pada input dalam form saat loading dan assert handler submit hanya dipanggil sekali.
- Reduced motion: spinner sebagai indikator statis tanpa putaran plus teks status terlihat, kontainer status memakai `role status` dengan busy true tetap pada tombol, pengumuman tetap satu kali.

### 12. Footer Dedup (Requirement 12)

- Setiap tujuan satu tautan kanonis: katalog, artikel, tentang, kontak, kebijakan privasi, syarat layanan. Duplikat setelah normalisasi kanonis gagal.
- Normalisasi normatif berurutan pada path relatif `href` Next Link (bukan URL absolut): pastikan string adalah path relatif same-origin dulu, kupas query dan hash client-router dulu, decode persen dengan loop tunggal hingga stabil maksimal dua putaran lalu gagal jika masih mengandung persen-encoded (mencegah double-decode `%252F` menjadi `/`), lowercase path, collapse slash ganda, pastikan slash awal, kupas port eksplisit 80 dan 443 hanya jika host same-origin hadir, kupas subdomain `www` pada host same-origin, konversi punycode ke unicode sebelum bandingkan, hapus satu trailing slash kecuali root. Urutan ini diimplementasikan pada skrip normalisasi yang outputnya menjadi `footer-urls.md`. Klarifikasi: `href` Next Link adalah path relatif; URL absolut hanya dinormalisasi untuk memverifikasi same-origin lalu direduksi ke path sebelum perbandingan duplikat.
- Fixture uji wajib: `%252F` tidak boleh collapse menjadi slash, `www.` plus punycode IDN harus match bentuk unicode setelah konversi, query dan hash berbeda pada path sama dinyatakan duplikat.
- Label kanonis eksak: Katalog, Artikel, Tentang, Kontak, Kebijakan Privasi, Syarat Layanan. Mapping alternatif exhaustive: shop, shops, catalogue, catalog, katalogshop semuanya menjadi Katalog. About menjadi Tentang. Contact menjadi Kontak. Privacy menjadi Kebijakan Privasi. Terms menjadi Syarat Layanan. Label alternatif di luar mapping gagal dan wajib ditambah ke mapping dulu sebelum dipakai.
- Verifikasi query DOM tautan footer plus skrip normalisasi dengan output `docs/audit/footer-urls.md`, konsisten 375px dan 1280px dan terbaca screen reader.

```mermaid
flowchart TD
    A["Kumpulkan Href Footer"] --> B["Normalisasi Kanonis"]
    B --> C{"Duplikat Setelah Normalisasi"}
    C -- "ada" --> D["Gagal Perbaiki Footer"]
    C -- "tidak ada" --> E["Cek Label Kanonis"]
    E --> F["Tulis Footer Urls"]
```

### 13. Emoji Saffron dan Sandalwood (Requirement 13)

- Pemetaan tetap: kode bunga kuning menjadi teks Saffron, kode kayu menjadi teks Sandalwood, kode herbal menjadi ikon Leaf plus teks Herbal, kode lab menjadi teks Konsentrat plus ikon FlaskConical. Kode tidak dikenal memakai fallback teks kode mentah plus peringatan log, tanpa emoji fallback.
- Ikon Leaf dan FlaskConical memakai `aria-hidden` true dengan teks terlihat eksak di sebelahnya. Verifikasi NVDA dan VoiceOver.
- Pindai wajib nol hasil di seluruh repo memakai tiga lapis: `rg` emoji rentang unicode, `rg` kode unicode escape, pencarian alt dan src image mengandung emoji, plus `rg` CSS `content:` mengandung emoji dan `::before` atau `::after` dengan string emoji, plus `rg` variation selector `U+FE0F`. Pola skrip persis dilampirkan pada Testing Strategy. Satu lapis saja tidak cukup.

### 14. Clear Filter (Requirement 14)

- Saat filter aktif tombol memiliki teks terlihat atau label aksesibel hapus semua filter yang jelas dan kontras minimal 4,5 banding 1.
- Aktivasi klik sentuh Enter Space menghapus seluruh filter aktif, mengatur ulang hasil, memindahkan fokus deterministik ke heading hasil dengan id hasil katalog dan tabindex negatif satu. Jika heading tidak dirender karena hasil nol plus empty-state, fokus pindah ke fallback deterministik yaitu heading empty-state dengan id katalog kosong dan tabindex negatif satu. Kedua id dijamin ada salah satunya pada setiap render hasil.
- Saat tidak ada filter aktif tombol disembunyikan memakai display none keluar dari urutan Tab, tidak dirender sebagai disabled yang membingungkan.

### 15. Dead-Code Glass-Card (Requirement 15)

- Hapus definisi glass-card lama berisi blur plus shadow berwarna di `globals.css`, keyframes tak terpakai, seluruh pemakaian class termasuk konkatenasi dinamis, dan impor terkait hingga query `rg` nol hasil.
- Pola pindai normatif wajib nol hasil: nama glass case-insensitive, konkatenasi `glass` plus `card` termasuk bentuk `const c sama dengan glass plus -card`, akses CSS module `styles` dengan kunci `glassCard` atau `glass-card`, keyframes dan nama animasi terkait, impor globals di seluruh repo plus inspeksi impor. Perintah `rg` persis dilampirkan pada Testing Strategy.
- `lint`, `tsc`, `build` lolos dan diff pixelmatch halaman terdampak maksimal 0,1 persen piksel. Perbandingan bundle dilampirkan pada `baseline-15-glass.md`.

### 16. Rating Non-Warna (Requirement 16)

- Kontainer rating memiliki `aria-label` yang sama persis dengan teks terlihat. Simbol bintang visual `aria-hidden` true agar tidak diumumkan dua kali.
- Teks terlihat memakai desimal lokal satu angka koma pembulatan half-up beserta jumlah ulasan. Aturan normatif: nilai dihitung via `Math.round(v kali 10) bagi 10`, format id-ID dengan koma, selalu satu desimal kecuali kasus nol. Contoh 2,05 menjadi 2,1. Nilai di atas 5 dijepit ke 5 dan di bawah 0 dijepit ke 0 plus log peringatan. Tidak ada bentuk dua desimal.
- Kasus jumlah: 0 ulasan memakai teks `Belum ada ulasan` tanpa angka. 1 ulasan memakai bentuk tunggal `1 ulasan`. 2 atau lebih memakai bentuk jamak dengan tanda kurung sesuai contoh Glosarium. `aria-label` mencerminkan teks sama persis.
- Tetap terbaca pada grayscale dan screen reader, verifikasi emulasi grayscale plus axe plus NVDA dan VoiceOver manual memakai teks eksak Glosarium.
- Format contoh: nilai koma dengan jumlah ulasan dalam tanda kurung, tunggal memakai bentuk tunggal. String persis ada pada tabel Glosarium.

## Data Models

Tidak ada entitas database baru. Model data adalah token CSS, state UI, salinan eksak, dan artefak audit file.

### Model Token CSS

```mermaid
flowchart TD
    A["Globals CSS"] --> B["Token Scrim"]
    A --> C["Token Shadow"]
    A --> D["Token Danger"]
    A --> E["Token Fokus"]
    A --> F["Token Spasi Select"]
    A --> G["Token Stacking"]
    A --> H["Token Gerak"]
```

Prose: `B` berisi default dan strong sesuai tabel Architecture. `C` berisi sm md lg card netral oklch chroma 0. `D` berisi bg text border hover danger oklch hue 25. `E` berisi ring terang dan gelap surface-aware. `F` berisi offset 12px dan padding 36px select. `G` berisi bottom-nav 30, sticky-checkout 40, toast 50, modal 60 berurutan. `H` berisi motion statis 0ms.

Definisi TypeScript konseptual untuk state UI:

- `StickyCheckoutState`: `idle`, `navigating`, `busy-update`, `disabled-empty`, `blocked-offline`. Sama persis dengan 5 state pada diagram Requirement 2. Flag sibuk memakai `disabled` dan `aria-busy`. Tidak ada state keempat atau nama alternatif. Breakpoint desktop tidak menambah state; komponen hidden via CSS.
- `RetryState`: `isRetrying` boolean, timer tunggal 15 detik via `useRef` dengan cleanup, kategori error yaitu offline, timeout, server, validation-400, auth-401, forbidden-403, ratelimit-429, notfound-404, settled. Aktivasi paralel diabaikan saat true. Reset pada settle atau timeout. Batal pada unmount via AbortController.
- `DropdownState`: `expanded` boolean, `controlsId` string unik via `useId`, single-open per nav, fallback fokus ke sibling focusable atau `nav` berlabel, bukan heading `tabindex` negatif satu saja.
- `ButtonLoadingState`: `isLoading` boolean, `disabled` true, `aria-busy` true, live region tunggal `role status` terpisah.
- `RatingValue`: nilai numerik internal dijepit 0 sampai 5, teks tampil format lokal satu koma half-up, jumlah ulasan integer, bentuk singular saat satu, nol memakai teks belum ada, `aria-label` sama persis dengan teks terlihat.

### Glosarium Salinan Eksak Normatif

Tabel ini adalah source of truth. Test `aria-live` dan assert teks memakai konstanta ini persis, termasuk koma dan elipsis.

| Kunci | String literal eksak |
|---|---|
| `STICKY_NAVIGATE` | `Menuju pembayaran.` |
| `STICKY_BUSY` | `Memperbarui keranjang, mohon tunggu.` |
| `STICKY_OFFLINE` | `Offline. Checkout tersedia saat online.` |
| `CATALOG_OFFLINE` | `Koneksi terputus. Periksa internet lalu coba lagi.` |
| `CATALOG_TIMEOUT` | `Permintaan habis setelah 15 detik. Coba lagi.` |
| `CATALOG_SERVER` | `Terjadi gangguan server. Coba lagi.` |
| `CATALOG_400` | `Filter tidak valid. Periksa pilihan lalu coba lagi.` |
| `CATALOG_401` | `Sesi berakhir. Masuk untuk melanjutkan.` |
| `CATALOG_403` | `Akses ditolak. Hubungi dukungan jika perlu.` |
| `CATALOG_429` | `Terlalu banyak permintaan. Tunggu sebentar lalu coba lagi.` |
| `CATALOG_404` | `Katalog tidak ditemukan. Atur ulang filter.` |
| `CATALOG_EMPTY` | `Tidak ada hasil. Atur ulang filter.` |
| `LOADING_EXACT` | `Memuat, mohon tunggu.` |
| `RATING_ZERO` | `Belum ada ulasan` |
| `RATING_ONE_FMT` | `4,5 (1 ulasan)` sebagai contoh pola nilai koma 1 desimal plus tunggal |
| `RATING_MANY_FMT` | `4,5 (128 ulasan)` sebagai contoh pola nilai koma 1 desimal plus jamak |
| `CLEAR_FILTER_LABEL` | `Hapus semua filter` |

### Glosarium Fixture Normatif

Fixture terang: `hero-utama-terang.jpg`, `hero-notes-terang.jpg`. Fixture gelap: `hero-utama-gelap.jpg`, `hero-notes-gelap.jpg`. Varian strong dipakai hingga ambang terpenuhi ketika aset lebih terang daripada fixture terang.

### Model Artefak Audit

```mermaid
erDiagram
    CONTRAST ||--|| HERO : measures
    BASELINE ||--|| ANIMATION : lists
    ARROWS ||--|| FINDING : records
    FOOTER ||--|| LINK : normalizes
    BUILD ||--|| PERF : compares
```

Prose: `CONTRAST` adalah `contrast-hero.md` berisi skor CCA dan axe per hero per viewport per tema per titik sampel. `BASELINE` adalah `animations-baseline.md` berisi tabel animasi dari revisi utama sebelum perubahan dengan disposisi non-esensial vs padanan statis. `ARROWS` adalah `arrows.md` berisi file baris, tangkapan, disposisi, alasan allowlist. `FOOTER` adalah `footer-urls.md` berisi href mentah, href ternormalisasi, label kanonis, status duplikat. `BUILD` adalah artefak per tiket `baseline-<tiket>.md` plus agregat `baseline.md` append-only berisi skor Lighthouse, versi Lighthouse, throttling, dan bundle sebelum dan sesudah.

Kontrak artefak:

- `docs/audit/contrast-hero.md`: HEADLINE subcopy CTA kedua hero, viewport 375 dan 1280, tema terang dan gelap, fixture terang dan gelap, tiga titik sampel, computed font-weight dan ukuran px, nilai terendah dan ambang, lolos atau gagal, plus bukti larangan opacity dan bg-clip.
- `docs/audit/animations-baseline.md`: baris pertama commit `main` plus perintah `rg` persis plus versi `rg`, lalu tabel nama animasi, lokasi, pemicu, disposisi, padanan statis, plus output `ast-grep` cross-check.
- `docs/audit/arrows.md`: file baris, tangkapan, disposisi bermakna atau dekoratif, alasan allowlist dengan kriteria label eksplisit.
- `docs/audit/footer-urls.md`: output skrip normalisasi kanonis, nol duplikat setelah normalisasi, mencakup kasus persen ganda, port, www, punycode, query, hash, dengan fixture `%252F` dan `www.` plus punycode.
- `docs/audit/baseline-<tiket>.md` per tiket: baseline `main` tercatat untuk Lighthouse dan bundle sebagai pembanding regresi per tiket, memuat versi Lighthouse, throttling Moto G4 plus 4x CPU, skor sebelum dan sesudah, commit hash, nama tiket. `docs/audit/baseline.md` agregat bersifat append-only per commit dan tidak ditulis langsung oleh tiket paralel; CI menggabungkan file per tiket menjadi agregat saat merge queue.

## Error Handling

Katalog error terpusat membedakan error vs empty-state, dengan siklus retry deterministik dan penanganan offline sticky checkout.

Kategori dan salinan eksak memakai kunci Glosarium:

- Offline: kegagalan koneksi menampilkan `CATALOG_OFFLINE`.
- Timeout: permintaan habis setelah 15 detik menampilkan `CATALOG_TIMEOUT`.
- Server: galat 5xx menampilkan `CATALOG_SERVER`.
- Validation 400: filter tidak valid menampilkan `CATALOG_400` inline pada field, fokus ke field pertama invalid, tanpa `role alert` global.
- Auth 401: menampilkan `CATALOG_401` dan redirect login dengan `return_to` terjaga dan tervalidasi same-origin. Norma open-redirect: `return_to` hanya diterima jika string diawali slash tunggal, tidak diawali slash ganda, tidak mengandung skema atau host, dinormalisasi via parser URL dengan base same-origin. Jika gagal validasi, fallback ke `/`. Relevan dengan Auth.js v5 Credentials dan cookie-gate `src/proxy.ts`: proxy tetap menahan `/admin` dan `api/admin` walau `return_to` dimanipulasi, dan test assert manipulasi `return_to` absolute tidak keluar origin.
- Forbidden 403: menampilkan `CATALOG_403` netral plus kontak dukungan.
- Rate-limit 429: menampilkan `CATALOG_429`, tombol retry disabled hingga cooldown `Retry-After` lewat.
- Not-found 404 katalog: menampilkan `CATALOG_404` netral plus aksi atur ulang filter.
- Empty-state: muat sukses nol hasil memakai `CATALOG_EMPTY` gaya netral tanpa danger dan tanpa alert, tawarkan aksi netral atur ulang filter. Bukan error.

Peran live region normatif konsisten dengan Requirement 8: error muat gagal memakai `role alert` satu kali pada kontainer error. Status retry sibuk memakai `role status` satu kali pada kontainer terpisah, bukan `alert`. Tidak ada elemen dengan kedua peran sekaligus. Empty-state tidak memakai keduanya.

Siklus retry tunggal:

```mermaid
stateDiagram-v2
    [*] --> Idle
    Idle --> Retrying : aktifkan saat bebas
    Retrying --> Idle : settle sukses
    Retrying --> Idle : settle gagal
    Retrying --> Idle : timeout 15 detik
    Retrying --> Batal : unmount batal
```

Prose detail: aktivasi saat `isRetrying` false mengatur true, menonaktifkan tombol via `disabled` plus `aria-busy` true, mengabaikan aktivasi paralel selama true, memicu ulang permintaan sama via fetch dengan AbortController, mereset false plus mengaktifkan ulang tombol pada settle atau timeout 15 detik. Timer tunggal disimpan pada `useRef` dengan cleanup pada unmount dan pada settle. Pada unmount selama true batalkan permintaan via abort dan tahan update status setelah unmount. Berhasil ganti tampilan error dengan data benar tanpa reload penuh. Gagal tampilkan kategori baru dengan salinan eksak dan tombol aktif kembali setelah settle, tanpa loop otomatis, tanpa layar kosong, tanpa retry otomatis pada event online. Retry berikutnya wajib aktivasi eksplisit.

Aturan timer koneksi pulih: jika koneksi pulih pada detik ke-14 selama retry berjalan, tunggu settle atau timeout 15 detik yang sama tanpa reset timer. Hasil mengikuti kategori akhir aktual timeout atau sukses, bukan kategori offline awal. Konsisten dengan diagram sticky `Navigating` ke `BlockedOffline`.

Sticky checkout offline dan sibuk:

```mermaid
sequenceDiagram
    participant U as Pengguna
    participant T as Tombol Sticky
    participant K as Keranjang
    U->>T: Ketuk saat offline
    T->>K: Cek koneksi
    K-->>T: Offline
    T->>U: Tahan dan tampilkan offline
```

Prose varian sibuk: ketuk saat update berjalan abaikan navigasi, pertahankan sibuk via disabled plus busy true plus pengumuman `STICKY_BUSY`, tahan hingga settle tanpa antrean. Jika settle kosong, tetap tahan navigasi, reset ke status `disabled-empty`, tanpa navigasi query empty. Jika offline selama sibuk, batalkan navigasi tertunda, tampilkan `STICKY_OFFLINE`, reset sibuk setelah settle.

Tampilan error wajib memakai token danger via Button varian danger untuk aksi destruktif terkait error dan token danger Glosarium untuk permukaan error, bukan hex hardcoded. `role alert` hanya untuk error muat gagal, tidak untuk empty-state.

## Testing Strategy

Strategi mengikuti Verification Tools and Definition of Done. Tanpa bukti pada path artefak tiket belum done dan CI menahan merge.

Matriks viewport dan tema:

- Viewport 375px dan 1280px untuk kontras hero, footer, loading Button. Tambahan 320px dan 414px untuk tap target filter dan safe-area.
- Tema terang dan tema gelap netral yang didukung untuk kontras hero dan fokus. Fixture referensi terang dan gelap dipakai pada kedua viewport dan kedua tema.
- Emulator: Chrome Device Toolbar 320, 375, 414, uji fisik iPhone notch dan Android nav bar untuk safe-area sticky checkout.

Alat per tiket:

- Kontras: axe `color-contrast` sebagai gate pada hasil render akhir dengan overlay final, cross-check CCA pada tiga titik sampel per elemen teks, ambang berbasis ukuran aktual dengan definisi bold computed minimal 700, plus gate larangan opacity di bawah 1 dan `bg-clip-text` pada selektor hero. Bukti pada `contrast-hero.md` plus tangkapan terang dan gelap. Chevron select memakai CCA 3 banding 1 terhadap latar field. Fokus memakai CCA 3 banding 1 terhadap latar berdampingan via `pickFocusToken` plus test hidrasi SSR. Clear filter memakai 4,5 banding 1.
- Keyboard dan screen reader: Tab dan Shift-Tab dan Escape manual plus axe plus NVDA dan VoiceOver untuk ARIA. Dropdown disclosure diverifikasi tanpa perangkap Tab, single-open multi-instance, fallback ke sibling focusable atau `nav` berlabel plus test tab-sequence setelah fallback, dan fokus kembali deterministik. Pengumuman ganda wajib manual, tidak cukup axe. Rating satu pengumuman diverifikasi manual dengan bintang `aria-hidden`. Select kustom diverifikasi pola Listbox dengan buffer 500ms, Home End, Tab menutup.
- Tap target: bounding rect minimal 44 untuk teknik min dan padding, computed style before plus `elementFromPoint` hit-test untuk teknik before, ruler overlay 44, tap test manual, jarak edge-to-edge minimal 8 antar area efektif.
- Gerak: emulasi reduce di Rendering DevTools plus inspeksi CSS dan JS plus hook reduced motion, diperiksa terhadap baseline sebelum perubahan dengan perintah `rg` plus `ast-grep` tercatat termasuk versi `rg` dan commit `main`. Skeleton tanpa shimmer, spinner padanan statis, fokus instan 0ms. Selektor global bintang dilarang dan digagalkan `rg`.
- Token terlarang: lapis satu `rg` teal cyan aqua wajib nol hasil termasuk nama token baru tanpa pengecualian alias, lapis dua `rg` fungsi warna direviu baris per baris dengan tabel konversi oklch via `culori.parseOklch` chroma maksimal 0,02 toleransi 0,002 termasuk pola tanpa string teal, plus visual regression halaman terdampak.
- Dead-code: `rg` glass case-insensitive plus konkatenasi dinamis plus `styles` kunci `glassCard` plus keyframes plus impor globals wajib nol hasil, pixelmatch maksimal 0,1 persen.
- Panah: `rg` exhaustive menghasilkan `arrows.md` dengan triase allowlist dan kriteria label eksplisit, kategori breadcrumb back chevron indikator dikecualikan, verifikasi visual RTL `dir` rtl dan axe setelah hapus.
- Footer: query DOM tautan footer plus skrip normalisasi kanonis berurutan kupas query hash, decode loop tunggal stabil, lowercase, collapse slash, slash awal, kupas host same-origin, kupas port 80 dan 443, kupas www, punycode ke unicode, hapus trailing slash, dengan output `footer-urls.md`, nol duplikat setelah normalisasi, label kanonis eksak plus mapping Shop exhaustive, plus fixture `%252F` dan `www.` punycode.
- Emoji: `rg` emoji plus kode unicode plus pencarian alt dan src image plus CSS `content` plus `before` atau `after` plus variation selector wajib nol hasil.
- Sticky desktop dan timer: resize ke 1024 assert state不变 dalam arti state dipertahankan dan tidak ada pengumuman baru, test ketuk ganda memakai fake timer plus `userEvent` deterministik.
- Kualitas dan regresi: `lint` tanpa error, `tsc` tanpa error, `build` prerender tanpa regresi visual halaman terdampak ambang pixelmatch 0,1 persen, `test` unit plus integration tanpa gagal, Lighthouse pada Chrome Stabil versi tercatat throttling Moto G4 plus 4x CPU slowdown dengan Accessibility minimal 90 Best Practices minimal 90 Performance tanpa regresi lebih dari 10 poin vs baseline tercatat, perbandingan bundle saat hapus dead-code atau ubah animasi dilampirkan pada `baseline-<tiket>.md` masing-masing, bukan satu file bersama.

Gerbang selesai tiap tiket: lampirkan skor CCA dan axe dan Lighthouse, tangkapan viewport terang plus gelap, output `rg` nol hasil plus hasil reviu lapis dua, inventaris animasi dan panah, output `lint` dan `tsc` dan `build` dan `test` pada path artefak per tiket. Setiap tiket menulis `docs/audit/baseline-<tiket>.md` sendiri (contoh `baseline-01-hero.md` hingga `baseline-16-rating.md`) berisi versi Lighthouse, throttling, commit hash, dan bundle sebelum dan sesudah sebagai gate CI per tiket. Dilarang menulis langsung ke `docs/audit/baseline.md` dari branch tiket paralel; agregat tersebut hanya ditulis oleh merge queue yang menggabungkan file per tiket. Merge lolos hanya jika semua artefak ada dan scope file sesuai tabel mapping.

## Tasks

Urutan eksekusi incremental per batch. Setiap tiket mengikuti pola test gagal dulu, implementasi minimal, verifikasi artefak. Jangan lanjut ke tiket berikutnya dalam batch yang sama tanpa gate tiket saat ini lolos. Jangan buka batch berikutnya tanpa semua gate batch saat ini lolos plus pixelmatch batch maksimal 0,1 persen.

Batch H (tiket 1-4, fondasi visual dan gerak):

1. Hero kontras
   1. Tulis test gagal: assert computed font-weight minimal 700 untuk ambang besar, assert axe `color-contrast` pada 8 kombinasi fixture kali viewport kali tema, assert tiga titik sampel CCA terendah lolos, assert larangan opacity di bawah 1 dan bg-clip pada selektor hero.
   2. Implementasi minimal: terapkan `--overlay-scrim-default` dan `--overlay-scrim-strong` otomatis tanpa prop per-aset, hanya pada file mapping tiket 1.
   3. Verifikasi: tulis `docs/audit/contrast-hero.md` plus `docs/audit/baseline-01-hero.md`, tangkapan, jalankan `lint`, `tsc`, `build`, `test`, Lighthouse sesuai gate.
2. Sticky checkout
   1. Tulis test gagal: assert 5 state, ketuk ganda 500ms satu navigasi via fake timer plus `userEvent`, `busy-update` tahan navigasi, offline saat sibuk batalkan dan tampilkan `STICKY_OFFLINE`, resize desktop pertahankan state tanpa pengumuman.
   2. Implementasi minimal: mesin 5 state, `aria-busy`, live region polite terpisah, token `--z-sticky-checkout` 40, safe-area, hidden desktop via CSS saja.
   3. Verifikasi: emulator notch dan nav bar, assert string Glosarium persis, tulis `docs/audit/baseline-02-sticky.md`, gate CI.
3. Dropdown Parfum
   1. Tulis test gagal: assert `aria-controls` unik via `useId`, single-open dua instance, Tab natural tanpa trap, Escape fokus deterministik, fallback unmount ke sibling focusable plus test tab-sequence, iPadOS tap beralih.
   2. Implementasi minimal: disclosure `nav` plus `ul` tanpa `role menu`, tanpa roving pemblokir Tab, hanya pada file mapping tiket 3.
   3. Verifikasi: NVDA dan VoiceOver pengumuman ganda manual, axe, tulis `docs/audit/baseline-03-dropdown.md`, gate CI.
4. Reduced motion
   1. Tulis test gagal: jalankan skrip `rg` plus `ast-grep` ekstraksi pada `main`, assert `animations-baseline.md` exhaustive dengan baris pertama commit plus perintah plus versi `rg`, assert tidak ada selektor global bintang.
   2. Implementasi minimal: media query per komponen plus `useReducedMotion`, padanan statis per baris baseline, durasi `--motion-static` 0ms.
   3. Verifikasi: emulasi DevTools, inspeksi CSS dan JS, tulis `docs/audit/baseline-04-motion.md`, gate CI.
   4. Gate batch H: `rg` token terlarang per batch, pixelmatch halaman hero dan nav maksimal 0,1 persen, gabungkan artefak batch ke agregat.

Batch M1 (tiket 5-7, kontrol dan token):

5. Tap target filter
   1. Tulis test gagal: assert chip padding, checkbox before 44, hapus min-44, pagination min-44, jarak edge-to-edge 8px pada 320 375 414 via hit-test.
   2. Implementasi minimal: terapkan teknik per kontrol sesuai pemetaan.
   3. Verifikasi: `getBoundingClientRect`, `getComputedStyle` before, `elementFromPoint`, ruler overlay, tap manual, tulis `docs/audit/baseline-05-tap.md`.
6. Select chevron
   1. Tulis test gagal: assert token offset 12px padding 36px, assert tidak ada hardcoded kanan 3 padding 8, assert reset `appearance` lintas browser, assert buffer 500ms Home End Tab Escape.
   2. Implementasi minimal: native statis dan kustom Listbox dengan rotasi 180 derajat instan saat reduce.
   3. Verifikasi: CCA chevron 3 banding 1, keyboard manual, tulis `docs/audit/baseline-06-select.md`, gate CI.
7. Shadow monokrom
   1. Tulis test gagal: assert lapis satu `rg` teal cyan aqua nol hasil, assert semua shadow konversi oklch via `culori.parseOklch` chroma maksimal 0,02 toleransi 0,002 dengan normalisasi persen dan none.
   2. Implementasi minimal: ganti ke `--shadow-sm` md lg card, hapus alias teal, tambah token baru hanya netral.
   3. Verifikasi: tabel lapis dua baris per baris plus visual regression, tulis `docs/audit/baseline-07-shadow.md`, gate CI.
   4. Gate batch M1: `rg` shadow dan spacing, pixelmatch filter dan select maksimal 0,1 persen.

Batch M2 (tiket 8-10, error fokus panah):

8. Error fetch dan retry
   1. Tulis test gagal: assert kategori offline timeout 5xx 400 401 dengan validasi `return_to` same-origin 403 429 404 empty-state, assert `isRetrying` abaikan paralel, timer tunggal 15 detik `useRef`, AbortController tanpa update setelah unmount, `alert` versus `status` benar.
   2. Implementasi minimal: mesin retry, token danger, salinan Glosarium persis, tanpa retry otomatis.
   3. Verifikasi: sequence sukses gagal timeout unmount, aturan detik-14 tanpa reset timer, tulis `docs/audit/baseline-08-error.md`, gate CI.
9. Focus indicator
   1. Tulis test gagal: assert `outline 2px solid token offset 2px`, assert `pickFocusToken` pilih 3 banding 1, assert larangan `currentColor`, assert forced-colors dan anti-clipping hero, assert hidrasi SSR tanpa flicker.
   2. Implementasi minimal: token surface-aware per permukaan, default SSR plus `useLayoutEffect` swap atau `light-dark()`, trap hanya modal, Tab natural dropdown.
   3. Verifikasi: CCA berdampingan terang gelap, axe, Tab manual, tulis `docs/audit/baseline-09-focus.md`.
10. Panah berlebihan
   1. Tulis test gagal: assert `arrows.md` exhaustive dengan kriteria label eksplisit, assert kategori breadcrumb back chevron indikator dikecualikan.
   2. Implementasi minimal: hapus dekoratif, pertahankan allowlist trailing LTR kanan 16px dan RTL kiri mirror.
   3. Verifikasi: snapshot RTL `dir` rtl, visual, axe, tulis `docs/audit/baseline-10-arrows.md`.
   4. Gate batch M2: `rg` danger dan panah, pixelmatch katalog dan artikel maksimal 0,1 persen.

Batch L (tiket 11-16, polish rendah):

11. Loading Button
   1. Tulis test gagal: assert single `role status` terpisah tanpa live ganda, assert `disabled` plus `aria-busy`, assert guard Enter `type submit` satu panggilan.
   2. Implementasi minimal: spinner `aria-hidden`, reservasi lebar, pengumuman `LOADING_EXACT` sekali.
   3. Verifikasi: `ResizeObserver` plus screenshot 375 1280 maksimal 2px, padanan statis reduce, tulis `docs/audit/baseline-11-button.md`.
12. Footer dedup
   1. Tulis test gagal: assert skrip normalisasi urutan kupas query hash decode loop tunggal lowercase collapse slash kupas host port www punycode trailing slash, assert mapping Shop exhaustive, assert fixture `%252F` dan `www.` punycode.
   2. Implementasi minimal: satu tautan kanonis per tujuan dengan label kanonis eksak, path relatif same-origin.
   3. Verifikasi: `footer-urls.md` nol duplikat, cek 375 1280 screen reader, tulis `docs/audit/baseline-12-footer.md`.
13. Emoji Saffron Sandalwood
   1. Tulis test gagal: assert pemetaan Leaf Herbal FlaskConical Konsentrat, assert fallback kode tak dikenal tanpa emoji, assert tiga lapis `rg` termasuk CSS content dan variation selector nol hasil.
   2. Implementasi minimal: teks eksak plus ikon `aria-hidden`, tanpa emoji.
   3. Verifikasi: NVDA VoiceOver, tulis `docs/audit/baseline-13-emoji.md`, gate CI.
14. Clear filter
   1. Tulis test gagal: assert hapus semua filter reset hasil, fokus ke heading hasil atau fallback empty-state saat hasil nol, tombol hidden via display none saat tak ada filter.
   2. Implementasi minimal: label `Hapus semua filter` kontras 4,5 banding 1.
   3. Verifikasi: keyboard Enter Space sentuh klik, axe, tulis `docs/audit/baseline-14-clear.md`.
15. Dead-code glass-card
   1. Tulis test gagal: assert `rg` glass case-insensitive plus konkatenasi plus `styles` kunci plus keyframes plus impor nol hasil.
   2. Implementasi minimal: hapus definisi blur shadow berwarna dan pemakaian.
   3. Verifikasi: `lint` `tsc` `build` lolos, pixelmatch maksimal 0,1 persen, bundle pada `baseline-15-glass.md`.
16. Rating non-warna
   1. Tulis test gagal: assert half-up satu koma, `0 ulasan` menjadi `Belum ada ulasan`, `1 ulasan` tunggal, `2,05` menjadi `2,1`, jepit di atas 5 di bawah 0, bintang `aria-hidden`, `aria-label` sama dengan teks terlihat.
   2. Implementasi minimal: format id-ID koma plus jumlah dalam kurung.
   3. Verifikasi: grayscale, axe, NVDA VoiceOver satu pengumuman, tulis `docs/audit/baseline-16-rating.md`.
   4. Gate batch L: `rg` emoji glass plus footer, pixelmatch footer dan kartu maksimal 0,1 persen, merge queue gabungkan semua `baseline-<tiket>.md` ke `baseline.md` agregat.
