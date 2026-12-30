# Design Document

## Overview

Mengubah `MobileBuyBar` pada PDP menjadi icon-only di mobile via prop `compact` pada `AddToCartButton`. Tombol primary bulat 48x48 tanpa teks visual, berisi komposisi ikon `ShoppingCart` 18px + badge `Plus` 14px dari lucide-react. Hero PDP tidak berubah secara visual. Semua state mengikuti mode icon-only dengan `aria-label` exact berbahasa Indonesia dan satu live-region SR-only yang diletakkan di luar subtree hidden bar.

Token dan komponen existing yang dipakai ulang (sumber kebenaran tunggal `src/app/globals.css` via `@theme`, palet monokrom hitam-putih-abu):

- Base `Button` existing `variant="primary"`, API `className` passthrough via `cn()` / `tailwind-merge` existing. Tidak ada varian baru, tidak ada `size="icon"`, tidak ada perubahan `Button.tsx`.
- Token warna `--color-button-bg` dan `--color-button-text` (light `src/app/globals.css:51-52`, dark `src/app/globals.css:124-125`). Klarifikasi: istilah "Moss" pada draf awal = nilai aktual token ini, bukan token baru.
- Geometri `h-12 w-12 rounded-full p-0` pada `Button`, radius bulat penuh, ukuran badge `h-5 w-5`.
- Ikon lucide-react: `ShoppingCart` 18px, `Plus` 14px, `Loader2` 18px, `Check` 18px. Heading Cormorant dan UI sans-serif tidak tersentuh.
- Utilitas `sr-only` Tailwind existing untuk live-region. Tidak ada kelas live-region baru.
- Aturan global `prefers-reduced-motion` di `src/app/globals.css:368-384` tetap mekanisme dasar, tetapi PR wajib menempel isi verbatim lines 368-384 di deskripsi PR dan membuktikan ia menetralkan `animation` bukan hanya `transition`. Sampai terbukti, `Loader2` compact WAJIB membawa pengecualian eksplisit tunggal `motion-reduce:animate-none` (satu-satunya kelas `motion-reduce:` yang diizinkan di fitur ini).

Elemen baru yang ditandai eksplisit untuk Design Systems Lead:

1. Prop `compact?: boolean = false` pada `AddToCartButton` (satu-satunya prop baru).
2. Atribut test hook `data-testid="mobile-buy-bar"` pada root bar — test-only, tanpa efek visual.
3. Pengecualian `motion-reduce:animate-none` pada `Loader2` compact saja (lihat di atas) — bukan pola umum per-tombol.

Badge `Plus` bukan token baru: ia memakai ulang token `--color-button-*` yang sama (`bg` / `text` / `ring` terbalik). Tidak ada token warna, copy, BottomNav, radius/spacing, variabel CSS, maupun Button base baru. Pemakaian `compact` di luar `MobileBuyBar` di luar scope.

Landmark dikunci (menggantikan klaim slash `complementary`/`region` yang tidak testable): root bar WAJIB `role="region" aria-label="Beli cepat"`. Hero CTA hidup di landmark `main` implisit tanpa `role` tambahan. Ekspektasi SR yang testable: dua tombol bernama identik, satu di `main` (`#pdp-hero-cta`) dan satu di `region` bernama `Beli cepat` (`[data-testid="mobile-buy-bar"]`). Uji SR manual wajib menyebut kedua landmark exact ini. Bila atribut landmark absen atau berbeda, gerbang a11y gagal.

Koreksi duplikat nama aksesibel: `MobileBuyBar` memakai `md:hidden` sehingga `display none` pada desktop 1280x800, tetapi pada viewport <768px hero `#pdp-hero-cta` (`src/app/(storefront)/parfum/[slug]/page.tsx:192-193,266-271`) tetap ter-mount di DOM — observer di `MobileBuyBar.tsx:32-38` hanya men-toggle visibilitas bar, hero tidak di-unmount. Maka saat keduanya visible terdapat dua tombol untuk aksi sama. Spek ini mengunci: (a) kedua tombol memakai `aria-label` exact yang sama (`Tambah ke keranjang` pada state default, dan seterusnya per tabel paritas), dan (b) selector e2e/UI-test wajib di-scope ke container (`#pdp-hero-cta` vs `[data-testid="mobile-buy-bar"]`), tidak pernah query global tanpa scope pada viewport mobile.

Strategi live-region tunggal (anti pengumuman ganda): hanya bar yang memiliki live-region. Hero `#pdp-hero-cta` dan varian non-compact WAJIB TIDAK memiliki sibling `role=status` dan WAJIB TIDAK memiliki `aria-live` pada `Button`. Sukses pada hero hanya disampaikan visual (ikon/teks `Ditambahkan!` + toast), tanpa live-region. Sukses pada bar disampaikan via satu sibling `role=status` bar. Hanya kontrol yang di-tap yang memperbarui announcer-nya; kontrol lain tetap stale. Maka walau hero+bar keduanya visible sesaat, hanya ada maksimal satu pengumuman. Detail di Components and Interfaces.

Safe-area dikunci inner-saja (tanpa opsi ganda): `env(safe-area-inset-bottom)` WAJIB hanya pada inner container via `max(0.75rem, env(safe-area-inset-bottom))`. Outer WAJIB tidak mengandung string `env(` apa pun. Sebelum/sesudah konkret — sebelum (existing): outer `class bottom-[60px]` + `style paddingBottom max(0.75rem, env(safe-area-inset-bottom))`, inner tanpa `env()`. Sesudah (terkunci): outer `class bottom-[60px]` tanpa `style` safe-area, inner `style paddingBottom max(0.75rem, env(safe-area-inset-bottom))` sebagai satu-satunya `env()`. Dilarang menjumlahkan dua `env()` pada dua lapis. PR mencatat nilai `bottom-*` aktual dan tinggi BottomNav aktual apa adanya.

Bukti bukan klaim: tidak ada bagian dokumen ini yang boleh dibaca sebagai "lolos AA / lolos axe / lolos visual" tanpa artifact. Setiap gerbang di Testing Strategy mewajibkan lampiran di deskripsi PR + link CI artifact: output `npx tsc --noEmit`, output `rg` aktual, tabel kontras `polished.getContrast` dengan angka vs nilai aktual `globals.css`, output `axe-core`, catatan uji Tab/SR manual, isi verbatim `globals.css:368-384`, dan screenshot/threshold. Klaim tanpa angka dan artifact = belum lolos.

## Architecture

Tidak ada perubahan service layer, API route, Zod, Prisma, auth, `proxy.ts`, env, maupun Cloudinary. Perubahan produk terbatas pada tiga path: `src/components/parfum/AddToCartButton.tsx`, `src/components/parfum/MobileBuyBar.tsx`, dan migrasi selector di `tests/e2e/checkout.spec.ts` + `tests/e2e/order-detail.spec.ts` + `tests/e2e/buyer-journey.spec.ts` (ketiga file eksplisit; file tambahan hanya bila terbukti via `rg` struktural yang outputnya dilampirkan — lihat Gerbang E). `globals.css`, file BottomNav, dan parent PDP (`src/app/(storefront)/parfum/[slug]/page.tsx`) SHALL NOT disentuh kecuali penambahan `aria-label` penyamaan pada hero CTA bila belum sama (perubahan satu atribut, tanpa perubahan visual).

Koreksi fakta offset (menggantikan contoh `bottom-20` / `h-16` yang salah): nilai aktual yang dibaca dari `MobileBuyBar.tsx:35-38` adalah class `bottom-[60px]` pada outer `div` plus `style={{ paddingBottom: "max(0.75rem, env(safe-area-inset-bottom))" }}` pada outer yang sama. Tidak ada sumber kebenaran tinggi BottomNav yang terkunci di repo — PR wajib membaca dan mencatat nilai aktual BottomNav + nilai `bottom-*` aktual apa adanya, bukan memakai angka contoh 80px/64px/16px sebagai fakta. Implementasi wajib memindahkan `env()` ke inner sesuai Before/After di Overview; varian outer-bila-inner-bersih tidak lagi valid.

```mermaid
flowchart TD
  A["PDP mobile render"] --> B["Hero non-compact scoped selector"]
  A --> C["MobileBuyBar compact true"]
  C --> D["AddToCartButton compact"]
  D --> E["Button primary plus className passthrough"]
  E --> F["Icon state per priority table"]
  C --> G["Fixed overlay above BottomNav plus safe-area"]
```

Alur di atas menegaskan batasan scope: hero dan BottomNav tidak berubah visual; hanya bar bawah yang mengonsumsi varian `compact`. Bar tidak dirender secara visual pada `md` ke atas (`display none`). Jika asersi negatif `tailwind-merge` (ada `h-12 w-12 rounded-full p-0`, absen `px-6` / `py-3`) gagal, implementasi berhenti dan eskalasi ke Design Systems Lead, tidak membuat varian ad-hoc.

```mermaid
sequenceDiagram
  participant U as User
  participant B as CompactButton
  participant C as CartLogic
  participant T as FeedbackTimer
  U ->> B : tap tambah
  B ->> C : add parfumId
  C -->> B : success
  B ->> T : start 2000ms window
  B -->> U : Check plus label Ditambahkan
  T -->> B : expire revert icon
```

Timer prod memakai konstanta tunggal `SUCCESS_FEEDBACK_MS = 2000` yang diekspor dari file `AddToCartButton`, disimpan di `useRef` dengan aturan clear yang dikunci: `clearTimeout` eksplisit hanya sebelum `setTimeout` baru pada transisi saving menuju sukses, plus cleanup `useEffect` return-cleanup pada unmount. Guard `onClick` di dalam jendela sukses adalah pure no-op tanpa `clear` dan tanpa `set` baru sehingga timer tidak restart. Guest tidak memulai timer sama sekali sesuai Components and Interfaces baris 4. Tes unit memakai fake-timer (`vi.useFakeTimers` + `act` + `advanceTimersByTime`), bukan timer nyata — lihat Gerbang C.

## Components and Interfaces

### AddToCartButton + `compact`

Signature terkunci: `{ parfumId, outOfStock } + compact?: boolean`. Tidak ada prop produk baru `isLoading`, `disabled`, atau `onClick` passthrough. `saving` adalah alias perilaku untuk state internal `saving === true` (state internal existing `saving` / `feedback`), bukan prop. `compact` default `false` merender varian penuh berteks tanpa perubahan perilaku, urutan render, atau handler.

Kunci `size` dan divergensi `isLoading` yang disengaja (menggantikan ketergantungan implisit pada `tailwind-merge`): pemanggil compact wajib meneruskan `size="md"` eksplisit (nilai default base) sehingga input ke `cn()` selalu deterministik: `cn(base, sizes["md"], "h-12 w-12 rounded-full p-0")`. Asersi negatif unit (`px-6` / `py-3` absen, `h-12 w-12 rounded-full p-0` hadir) adalah gerbang wajib; perilakunya diasumsikan fragile hingga dibuktikan hijau di PR dan kegagalan = eskalasi, bukan varian ad-hoc. `isLoading` base (`src/components/ui/Button.tsx:48-54,71-77`) sengaja TIDAK diteruskan karena base mengganti `children` dengan `"..."` dan sudah menangani `disabled || isLoading` + `aria-busy` untuk tombol berteks — perilaku itu menghancurkan komposisi ikon `ShoppingCart` + badge `Plus`. Oleh karena itu varian compact merender `Loader2` sebagai children manual dengan `disabled` manual + `aria-busy="true"`; ini divergensi yang disengaja, terdokumentasi, dan terbatas pada varian compact.

`title` dikunci selalu-render (menggantikan opsi "selalu atau hanya default"): pada varian `compact`, atribut `title` WAJIB selalu dirender dan nilainya WAJIB exact sama dengan `aria-label` state saat itu (default `Tambah ke keranjang`, saving `Menyimpan...`, sukses `Ditambahkan ke keranjang`, habis `Stok Habis`). Tidak ada state tanpa `title`, tidak ada nilai `title` yang berbeda dari `aria-label`. Unit wajib mengasersi kesamaan ini per state; e2e wajib mengasersi tidak ada regresi hover mouse pada narrow-desktop 375px.

Struktur DOM exact varian `compact` (state default; state lain mengganti isi `span` wrapper tetapi mempertahankan kelas geometri; live-region adalah sibling di luar root bar — lihat MobileBuyBar):

```html
<Button variant="primary" size="md" type="button" title="Tambah ke keranjang" aria-label="Tambah ke keranjang" className="h-12 w-12 rounded-full p-0">
  <span className="relative inline-flex h-[18px] w-[18px]">
    <ShoppingCart className="absolute inset-0 m-auto h-[18px] w-[18px]" aria-hidden="true" />
    <span className="absolute -right-1 -bottom-1 z-10 flex h-5 w-5 items-center justify-center rounded-full bg-[var(--color-button-text)] text-[var(--color-button-bg)] ring-2 ring-[var(--color-button-bg)]">
      <Plus className="h-[14px] w-[14px]" aria-hidden="true" />
    </span>
  </span>
</Button>
```

Loading memakai `Loader2 className="h-[18px] w-[18px] animate-spin motion-reduce:animate-none"` + `aria-hidden true`. Geometri badge dikunci dengan risiko terdokumentasi: badge `h-5 w-5` = 20px, `ring-2` = 2px per sisi, menyisakan sekitar 16px content box untuk ikon `Plus` 14px + centering `flex items-center justify-center`. Sisa 1px per sisi mepet sehingga WAJIB asersi overflow visual: `scrollWidth` dan `scrollHeight` badge dan ikon `Plus` tidak melebihi `clientWidth`/`clientHeight` lebih dari 1px pada 100% dan pada zoom 200%, plus screenshot zoom 200% dilampirkan (lihat Testing Strategy Visual). Bila overflow terdeteksi, eskalasi ke Design Systems Lead, bukan ubah ukuran ad-hoc.

Live-region (satu per bar, di luar wrapper `inert`, sebagai sibling root bar):

```html
<span role="status" aria-live="polite" className="sr-only">Tambah ke keranjang</span>
```

Aturan terkunci: geometri pada `Button` bukan `span` dalam; centering via `absolute inset-0 m-auto` dalam wrapper `relative inline-flex`; badge memakai ulang token button; semua ikon `aria-hidden="true"`; `type="button"` selalu dirender; `Button` sendiri SHALL NOT memiliki `aria-live` (pengumuman hanya via sibling `role=status`); `isLoading` SHALL NOT diteruskan ke base dengan rasional divergensi di atas; loading dirender sebagai `Loader2` children dengan `disabled` manual + `aria-busy="true"` + `motion-reduce:animate-none` eksplisit.

Preempsi `outOfStock` atas request in-flight yang tereksekusi (`AddToCartButton.tsx:29-52`): tidak ada `AbortController`; request yang sudah terkirim dibiarkan settle tetapi hasilnya dibuang via ref yang selalu fresh. Penempatan dikunci dalam handler:

1. Sinkronisasi ref: `const outOfStockRef = useRef(outOfStock)` + `useEffect(() => { outOfStockRef.current = outOfStock; })` agar cek pasca-`await` tidak membaca closure basi.
2. Urutan handler: `setSaving(true)` lalu `const ok = await addItem(parfumId)` lalu `if (outOfStockRef.current) return` SEBELUM setiap `setFeedback(true)` dan SEBELUM `toast` sukses, dengan `finally { setSaving(false); }` yang selalu jalan agar spinner tidak tertahan.
3. Preseden render dikunci: `if (outOfStock) → Stok Habis; else if (saving) → Menyimpan; else if (feedback) → Ditambahkan; else → default`. Tanpa `useEffect` reset tambahan — preseden render ini sendiri yang menjamin `saving=true` tidak pernah menahan spinner saat prop flip ke `outOfStock`, karena baris 1 menang dan `finally` membersihkan `saving`.

### MobileBuyBar

Memakai `AddToCartButton` dengan `compact={true}` permanen di dalam bar ini saja. Wrapper bar WAJIB gabungan atribut berikut tanpa variasi: `md:hidden` + `data-testid="mobile-buy-bar"` + `role="region" aria-label="Beli cepat"` + `inert` deklaratif saat hidden + `translate-y-full` saat hidden dengan `transition-transform duration-300` existing. Safe-area inner-saja sesuai Before/After di Overview: outer tanpa `env()`, inner satu-satunya `max(0.75rem, env(safe-area-inset-bottom))`. Tidak ada penjumlahan ganda. PR wajib mencatat nilai existing aktual yang ditemukan (format: `bottom-[60px]` + nilai `env()` per lapis sebelum/sesudah + tinggi BottomNav aktual yang dibaca dari kode) dan melampirkan screenshot 375x812 dengan asersi `document.documentElement.scrollWidth <= window.innerWidth`. Asersi `rg "env\\(safe-area" src/components/parfum/MobileBuyBar.tsx` wajib menunjukkan tepat satu kemunculan (inner saja); output dilampirkan.

Kontrak hidden yang disederhanakan: satu mekanisme tunggal = atribut boolean `inert` (React 19 native, deklaratif, tanpa `useRef`/`useEffect`) + posisi `translate-y-full` existing dengan `transition-transform duration-300` yang dipertahankan. DILARANG menambahkan `invisible` karena ia memotong animasi translate secara instan. DILARANG menambahkan `aria-hidden` pada wrapper yang sama, `disabled` paksa, atau `tabIndex={-1}` paksa — `disabled` tombol tetap mengikuti logika bisnis existing (`outOfStock`/saving) saja. Kriteria keluar defense-in-depth: tidak ada lapisan tambahan kecuali audit `axe-core` PDP mobile pada PR ini membuktikan focusable lolos ke dalam subtree hidden, dan bila terbukti maka tambahan dibahas terpisah, bukan ditumpuk preemptif. Live-region `role=status` SHALL berada di luar wrapper `inert` (sibling root bar) sehingga tidak ikut tersembunyi.

Matriks dukungan `inert` + fallback + uji Tab manual (menggantikan klaim `axe-core`-saja): target browser terkunci adalah Chromium Playwright ter-pin (CI) + Chrome/Edge 124+ + Safari 17.5+ + Firefox 125+ + Chrome Android terbaru. Dasar dukungan: `inert` native sejak Chrome 102, Edge 102, Safari 15.5, Firefox 112 — seluruh target di atas tercakup sehingga tidak ada polyfill yang dibundel. Fallback terkunci: bila feature-detect `"inert" in HTMLElement.prototype` false (browser lama di luar target), perilaku hidden dianggap gagal dan PR wajib eskalasi; tidak ada fallback `aria-hidden`/`invisible` diam-diam. `axe-core` tidak diterima sebagai bukti "tidak ada pengumuman saat hidden". Bukti wajib adalah uji Tab keyboard manual dengan langkah terkunci: (1) pada 375x812 bar visible, Tab maju/mundur mencapai tombol compact dengan focus-ring `focus-visible` base terlihat — screenshot dilampirkan; (2) scroll hingga bar hidden (`translate-y-full` + `inert`), Tab maju/mundur dari atas halaman tidak pernah mendarat di tombol hidden dan SR tidak mengumumkan perubahan live-region — catatan langkah + hasil dilampirkan. Target browser yang diuji manual dicatat exact di PR.

### Paritas state icon-only

Evaluasi dari atas ke bawah, baris pertama cocok menang, tidak ada kombinasi ganda:

```mermaid
stateDiagram-v2
  [*] --> Default
  Default --> Saving : tap start save
  Saving --> Success : save ok start timer
  Success --> Default : timer expire
  Default --> OutOfStock : outOfStock true
  Saving --> OutOfStock : outOfStock wins
  Success --> OutOfStock : outOfStock wins
```

Detail tiap state dipetakan sebagai berikut:

- Baris 1 `outOfStock === true` menang atas semua termasuk `saving` / feedback: komposisi `ShoppingCart` + `Plus` dengan gaya disabled base existing, `aria-label="Stok Habis"` exact kapital-H, `title` sama exact, `disabled true` (`aria-disabled` saja tidak diterima), live-region sibling ikut menampilkan `Stok Habis`.
- Baris 2 `saving === true` (hanya bila baris 1 false): `Loader2` 18px `animate-spin motion-reduce:animate-none` `aria-hidden true` tanpa ubah ukuran, tanpa forward `isLoading` (rasional divergensi di atas), `disabled` manual + `aria-busy true`, `aria-label="Menyimpan..."` + `title` sama exact dan live-region sama, klik ganda no-op via `disabled`.
- Baris 3 jendela sukses 2000ms: hanya dimasuki dari `saving` yang resolve sukses saat `outOfStockRef.current` false; `Check` 18px tanpa spin atau pulse, `aria-label="Ditambahkan ke keranjang"` + `title` sama exact dan live-region sama, `disabled false` tetapi `onClick` selama jendela diabaikan pure no-op tanpa `clearTimeout` dan tanpa `setTimeout` baru sehingga timer tidak restart; kedaluwarsa mengembalikan ikon default.
- Baris 4 default termasuk guest sebelum login: komposisi ikon default, `aria-label="Tambah ke keranjang"` + `title` sama exact dan live-region sama; hero `#pdp-hero-cta` memakai `aria-label` exact yang sama pada state default (penyamaan wajib) sehingga SR konsisten saat keduanya visible di mobile; guest tetap toast + `signIn("google")` identik varian penuh dengan penegasan eksplisit guest tidak memasuki state sukses dan tidak memulai timer `SUCCESS_FEEDBACK_MS=2000`. Hero tidak memiliki live-region (lihat Overview) sehingga tidak ada pengumuman ganda.

Pengumuman memakai satu mekanisme tunggal: sibling `role=status` plus `aria-live polite` plus `sr-only` yang memirror `aria-label` exact, diletakkan di luar subtree `inert`, hanya pada bar. Tidak ada `aria-live` pada `Button` interaktif itu sendiri. Tidak ada `role=status` pada hero.

## Data Models

Tidak ada perubahan Prisma schema, migrasi, seed, maupun Zod. Model data fitur ini murni props dan state komponen:

- Props: `parfumId` (existing), `outOfStock` (existing), `compact?: boolean = false` (satu-satunya tambahan baru).
- State internal existing: `saving: boolean`, jendela `feedback: boolean` dengan `SUCCESS_FEEDBACK_MS = 2000`, plus `outOfStockRef: RefObject<boolean>` yang disinkron via `useEffect` (internal, bukan prop, bukan design token).
- Nama aksesibel exact: `Tambah ke keranjang`, `Menyimpan...`, `Ditambahkan ke keranjang`, `Stok Habis`. Tidak ada string lain. Live-region menampilkan string yang sama persis. `title` WAJIB selalu dirender pada varian `compact` dengan string yang sama persis dengan `aria-label` state saat itu — tanpa pengecualian, tanpa opsi.
- Landmark: bar `role="region" aria-label="Beli cepat"`; hero tanpa role tambahan (di dalam `main`).
- Announcer: satu `role=status` milik bar; hero nol announcer.

```mermaid
flowchart LR
  A["Props plus compact"] --> B{"Priority row match"}
  B -- "row1 outOfStock" --> C["Label Stok Habis disabled"]
  B -- "row2 saving" --> D["Label Menyimpan busy"]
  B -- "row3 feedback" --> E["Label Ditambahkan guard no-op"]
  B -- "row4 default" --> F["Label Tambah guest same flow"]
```

Relasi ini bukan ER database; tidak ada tabel baru karena Non-Goals melarang perubahan persistence.

## Error Handling

- Preseden `outOfStock` tertinggi dan tereksekusi: bila `outOfStock` true saat `saving` atau feedback aktif, tombol beralih ke disabled `Stok Habis` via preseden render baris 1; request in-flight tidak di-abort tetapi hasilnya dibuang via `if (outOfStockRef.current) return` sebelum `setFeedback` atau `toast`; `finally setSaving(false)` selalu jalan sehingga tidak ada spinner tertahan dan tidak ada tambah kedua yang dikirim.
- Klik ganda saat saving: no-op via `disabled` manual. Klik ganda saat jendela sukses: no-op via guard handler murni tanpa `clearTimeout`, tanpa `setTimeout` baru, tanpa restart timer, dan tanpa tambah ganda (dibuktikan via spion `setTimeout`/`clearTimeout` pada fake-timer, bukan via toleransi waktu nyata).
- Timer bocor: `clearTimeout` eksplisit hanya sebelum `setTimeout` baru pada entri sukses plus cleanup `useEffect` return-cleanup mencegah `setState` pada komponen unmounted dan timer bertumpuk.
- Guest belum login: perilaku identik varian penuh (toast + `signIn("google")`), hanya nama aksesibel memakai `aria-label` baris default plus live-region sama dan `title` sama; guest tidak masuk feedback dan timer tidak berjalan.
- Bar hidden (`!visible`): `inert` + `translate-y-full` dengan transisi existing; Tab tidak mendarat di tombol hidden tanpa `invisible`/`aria-hidden`/`tabIndex` paksa; tidak adanya pengumuman live-region saat hidden dibuktikan via uji Tab/SR manual + matriks browser di atas, bukan via `axe-core` saja. Bila `axe-core` menemukan focusable dalam subtree hidden, eskalasi terpisah. Bila `inert` tidak didukung (feature-detect gagal), hidden dianggap gagal.
- Bukti override `cn()` gagal: jika `<button>` ter-render masih memuat `px-6` / `py-3` atau tidak memuat `h-12 w-12 rounded-full p-0` (dengan `size="md"` eksplisit), implementasi berhenti dan eskalasi ke Design Systems Lead, tidak membuat varian baru ad-hoc.
- Overflow badge: bila asersi `scrollWidth`/`scrollHeight` atau screenshot zoom 200% menunjukkan crop/overflow `Plus` 14px dalam badge 20px + `ring-2`, eskalasi ke Design Systems Lead, bukan ubah ukuran ad-hoc.
- Kontras gagal: dua pasangan wajib diukur via `polished.getContrast` terhadap nilai aktual `globals.css` pada kedua tema, bukan eyeball. Pasangan 1 tombol (`--color-button-text` di atas `--color-button-bg`) dan pasangan 2 badge terbalik (`--color-button-bg` di atas `--color-button-text`) masing-masing wajib minimal 4.5 banding 1 pada light dan dark, total empat sel tabel di PR dengan angka aktual. `ring` badge tidak dikecualikan: `ring-[var(--color-button-bg)]` adalah satu-satunya pemisah badge dari tombol sehingga kontras badge-vs-tombol wajib lolos sebagai bagian pasangan 2; ikon `Plus` 14px pada `h-5 w-5` hanya diterima bila tabel badge lolos di kedua tema. Tanpa tabel angka + link artifact, gerbang kontras dianggap belum lolos.

## Testing Strategy

Gerbang verifikasi per Requirement 6, tanpa `test:integration` (UI-murni):

- Gerbang A tipe: `npx tsc --noEmit` nol error; output perintah ditempel di PR.
- Gerbang B lint: `npx eslint` pada file produk tersentuh nol error; lint repo-wide CI tetap berjalan terpisah.
- Gerbang C unit (`npm run test:unit` penuh, fake-timer wajib): render 48x48 bulat tanpa teks dengan struktur DOM exact termasuk kelas badge lengkap dan asersi negatif absennya `px-6` / `py-3` (dengan `size="md"` eksplisit); tabel empat state termasuk preseden `outOfStock` membuang hasil in-flight (kasus: flip `outOfStock` true di tengah `saving` → render `Stok Habis`, `setFeedback`/`toast` tidak dipanggil, `saving` dibersihkan via `finally`), no-op double-click sukses tanpa restart timer (spion `setTimeout`/`clearTimeout` memastikan tidak ada `clear` atau `set` baru dari dalam jendela), guest tidak memulai timer, tanpa forward `isLoading`, `aria-busy` saat loading; `aria-label` exact per state plus mirror live-region sibling `role=status` yang berada di luar subtree hidden; landmark bar `role region` + `aria-label Beli cepat` hadir; hero tidak memiliki `role=status`; tidak ada `aria-live` pada `Button`; `type button`; `title` WAJIB selalu ada dan exact sama dengan `aria-label` per state (kegagalan satu state = gagal); `Loader2` membawa `motion-reduce:animate-none` plus isi verbatim `globals.css:368-384` ditempel di PR sebagai bukti global; asersi overflow badge `scrollWidth <= clientWidth + 1` dan `scrollHeight <= clientHeight + 1` pada badge dan ikon; cleanup timer unmount tanpa bocor; alur guest identik. Strategi timer yang dikunci: `vi.useFakeTimers()`, `fireEvent.click(...)`, `act(() => { vi.advanceTimersByTime(2000); })` untuk kedaluwarsa (dibatasi untuk test UI murni ini; larangan fake-timer knowledge-base hanya berlaku untuk test Prisma/pg-socket). DILARANG memakai timer nyata + toleransi 1500–2500ms + `vi.waitFor` 5000ms sebagai strategi utama karena lambat dan flaky.
- Gerbang D build: `npm run build` untuk prerender Next.js 16; output ditempel.
- Gerbang E e2e bertarget dan exhaustive: bukti exhaustive via DUA perintah yang output penuhnya dilampirkan di PR — (1) teks/aksesibel diperluas `rg "Tambah ke keranjang|Menyimpan|Ditambahkan ke keranjang|Ditambahkan!|Stok Habis|AddToCartButton|aria-label|title" tests/e2e` untuk menangkap `getByRole` dengan `name`, string `Menyimpan...`, exact `Ditambahkan ke keranjang`, `aria-label`, dan `title` yang lolos dari pola sempit sebelumnya; (2) struktural `rg "parfumId|compact|mobile-buy-bar|pdp-hero-cta" tests/e2e src` untuk menangkap selector espect. Cakupan eksplisit minimum: `tests/e2e/checkout.spec.ts`, `tests/e2e/order-detail.spec.ts`, DAN `tests/e2e/buyer-journey.spec.ts:65,69` (`Ditambahkan!`) — ketiganya wajib didaftar dan dimigrasi, tanpa sisa query global tanpa scope untuk tombol. Selector memakai `getByRole("button", { name: "Tambah ke keranjang", exact: true })` yang di-scope container per viewport: `page.locator('#pdp-hero-cta').getByRole(...)` untuk hero vs `page.locator('[data-testid="mobile-buy-bar"]').getByRole(...)` untuk bar, dengan strategi tunggu per state (tunggu label default sebelum tap, setelah tap sukses harapkan `Ditambahkan ke keranjang` lalu kedaluwarsa kembali). Viewport mobile 375x812 menguji compact di bar; regresi desktop 1280x800 menguji hero berteks. Emulasi memakai fixture viewport per-describe (mis. `test.describe("mobile", () => { test.use({ viewport: { width: 375, height: 812 } }); ... })`) pada project `chromium` existing (`playwright.config.ts:41-52`), tanpa project atau path spec baru, dan tanpa `test.use({ viewport })` tingkat-file yang menimpa `Desktop Chrome` serial 1-worker secara ambigu.
- A11y: Tab mencapai tombol saat visible dengan focus-ring `focus-visible` base (screenshot fokus keyboard di PR); Tab tidak mendarat saat hidden via uji manual terkunci di Components/MobileBuyBar pada browser target exact (Chromium ter-pin + Safari 17.5+ / Chrome 124+ bila tersedia), bukan via `axe-core` saja; kontras AA 4.5 banding 1 light dan dark per tabel dua pasangan kali dua tema dengan angka `getContrast()` aktual vs nilai `globals.css` (ring termasuk, tanpa pengecualian); audit `axe-core` PDP mobile tanpa pelanggaran critical atau serious baru termasuk tidak ada focusable dalam subtree hidden; uji SR manual untuk ekspektasi dua tombol bernama sama (`main` vs `region` bernama `Beli cepat`) plus verifikasi pengumuman tunggal (hanya announcer bar yang berbicara) dan tidak ada pengumuman saat hidden. Semua bukti (tabel angka, output axe, catatan Tab/SR dengan browser exact) di deskripsi PR dan CI artifact, bukan file repo baru.
- Visual (dua asersi terpisah, tanpa crop yang membatalkan): `await expect(page.locator("main")).toHaveScreenshot(...)` untuk hero + `await expect(page.locator('[data-testid="mobile-buy-bar"]')).toHaveScreenshot(...)` untuk bar compact, masing-masing dengan opsi terkunci `{ animations: "disabled", maxDiffPixelRatio: 0.01 }`, pada PDP mobile 375x812 light dan dark (bar `fixed` di atas BottomNav, safe-area `max()` inner-saja benar, `document.documentElement.scrollWidth <= window.innerWidth` pada 375x812 dengan nilai piksel existing yang dicatat apa adanya) plus screenshot desktop PDP dan perbandingan before-after. Stabilitas animasi dikunci: sebelum screenshot, tunggu `document.fonts.ready` + `waitForLoadState("networkidle")` + settle transisi `transition-transform duration-300` (tunggu eksplisit 400ms setelah toggle visible atau `waitForFunction` posisi stabil), lalu ambil screenshot dengan `animations disabled` sehingga `fixed` + BottomNav tidak flaky. Pin renderer dikunci: versi Chromium Playwright dari lockfile + runner CI `ubuntu-latest` dicatat di PR; baseline diambil dari artifact CI branch `main` pada commit SHA exact yang dikutip di PR (format: `baseline: main @ <SHA 7+ digit> + link artifact`). Tanpa SHA + link artifact, gerbang visual dianggap belum lolos. Screenshot bar dilarang eyeball-tanpa-threshold. Tambahan geometri: satu screenshot zoom 200% (`page.evaluate(() => { document.body.style.zoom = "2"; })` lalu screenshot bar + asersi overflow di atas) dilampirkan untuk membuktikan badge `Plus` tidak crop pada skala font besar.
