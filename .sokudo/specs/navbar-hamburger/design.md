# Design Document

## Overview

Status dokumen: DRAFT, NOT READY TO MERGE. Dokumen ini belum siap implementasi sampai dua gate di bawah terpenuhi dan artefaknya tertaut pada PR atau issue tertaut.

Mengganti trigger dropdown navigasi di `nav.fixed.top-0` (`src/components/layout/Navbar.tsx`) menjadi ikon hamburger standar `Menu` dan `X` dari `lucide-react` di semua breakpoint, tanpa menyatukan isi kedua menu yang ada.

- Menu A, katalog Parfum desktop (`Navbar.tsx:45-76`): trigger `Link href="/parfum"` berteks `Parfum` plus panel hover diganti tombol hamburger klik plus panel kondisional. Isi tetap katalog: Semua Parfum, gender, accord, Directory Brand.
- Menu B, overflow mobile (`Navbar.tsx:206-257`): trigger `Ellipsis` (`Navbar.tsx:193-201`) diganti hamburger. Isi tetap: Notes, Artikel, Brand, plus kondisional Kelola Situs, Masuk, Keluar.

Hamburger mobile untuk viewport di bawah `md` (uji 375px dan boundary 767px sebagai nilai turunan terdokumentasi, bukan sumber kebenaran) hanya mengendalikan Menu B. Hamburger desktop untuk viewport pada atau di atas `md` (uji 1024px dan boundary 768px sebagai nilai turunan terdokumentasi) hanya mengendalikan Menu A. Tidak ada unifikasi panel, tidak ada perubahan rute, tidak ada token warna baru.

Allowlist file PR, normatif dan tertutup. PR hanya boleh menyentuh path berikut, tanpa file baru lain tanpa approval Design Systems Lead: `src/components/layout/Navbar.tsx`, `src/app/globals.css` (hanya penambahan var `--navbar-md` pada blok `@theme`, tanpa token warna atau radius baru), `src/lib/navbar-breakpoint.ts` (satu helper breakpoint baru, satu-satunya rujukan runtime untuk query media), plus file test unit dan e2e navbar. Pembuatan file helper kedua, file util breakpoint alternatif, atau duplikat literal breakpoint di modul lain dilarang eksplisit.

Token dan komponen existing yang dipakai, dan daftar ini adalah satu-satunya allowlist. Daftar yang sama dipakai di Architecture, Components, dan Error Handling. Tidak ada token di luar daftar ini tanpa approval Design Systems Lead: `bg-background`, `text-text-muted`, `hover:text-primary`, `text-heading`, `text-danger`, `bg-surface`, `bg-surface/60`, `bg-surface/70`, `bg-danger/10`, `border-border`, `shadow-[var(--shadow-soft)]`; radius hanya `rounded-lg` untuk trigger, panel mobile, dan item katalog, dan `rounded-2xl` untuk panel desktop; outline `:focus-visible` `var(--color-primary)`; transisi `transition-colors` untuk hover dan fokus; ikon `Menu` dan `X` dari `lucide-react` dengan prop ukuran 22 yang diassert test; `<Button variant="primary" asChild>` untuk aksi Masuk. Area sentuh trigger `w-11 h-11` diassert di unit via class dan di e2e via rect minimal 44.

Gate bukti sebelum merge, WAJIB tertaut pada PR:

- G1. `npm run test` hijau pada DB test Docker, `npm run test:e2e` hijau untuk file navbar yang diubah, plus laporan axe terlampir untuk light dan dark via kontrol `ThemeToggle` produksi. Klaim kontras, klaim skeleton, dan klaim tidak ada fetch atau DB-write tidak berlaku sampai artefak ini ada. Klaim tidak ada fetch atau DB-write diassert via cek AST yang didefinisikan di Architecture, bukan via grep string.
- G2. Approval tertulis Design Systems Lead untuk setiap item a sampai f di bawah, tercatat sebagai komentar approval pada PR atau issue tertaut dengan nomor artefak. Tanpa nomor artefak tersebut PR SHALL NOT merge.

Elemen baru yang ditandai eksplisit untuk Design Systems Lead, SHALL NOT diimplementasi ad-hoc dan PR dengan elemen ini SHALL NOT merge tanpa G2:

- a. Penghapusan teks visible `Parfum` pada trigger desktop. Mitigasi navigasi via item Semua Parfum dengan `href="/parfum"` tidak menghapus status merge-blocker label visible.
- b. Copy `aria-label` desktop baru `Buka menu parfum` dan `Tutup menu parfum`.
- c. Pola disclosure baru yaitu `button` dengan `aria-expanded` plus `aria-controls` tanpa `role="menu"`, panel `div` biasa dengan `id` plus `aria-labelledby` tanpa `role="menu"`, dan item link atau button biasa tanpa `role="menuitem"`. Penggunaan `role="menu"`, `role="menuitem"`, atau `aria-haspopup="menu"` untuk navigasi ini dilarang eksplisit.
- d. Penghapusan class `group-hover` dan `group-focus-within` pada panel desktop, diganti render kondisional.
- e. Invarian exclusive-open behavioral plus penutupan via media-query, penutupan via route-change dengan hook yang dipin (`usePathname` plus `useSearchParams` dengan string `qs` turunan stabil sebagai dependensi), penutupan via `focusout`, aturan fokus-return saat resize, dan aturan otoritas tunggal JS atas boleh-terbuka dengan trigger `hidden` wajib `aria-expanded=false` plus `inert`, lima mekanisme terpisah tanpa token visual baru. Definisi timing dan hook di Architecture bersifat normatif untuk test.
- f. Perilaku outside-click panel mobile berbasis `pointerdown` capture plus fallback `touchstart` capture dengan deteksi `composedPath` plus fallback `contains`, dan perilaku `Escape` berbasis `keydown` yang hanya aktif saat panel terbuka dengan cek `event.key === "Escape"` plus aturan `stopPropagation`, behavioral tanpa token visual baru, dengan definisi inside dan outside serta urutan event di Architecture sebagai kontrak test.

## Architecture

Perubahan terlokalisasi. File yang diubah PR: `src/components/layout/Navbar.tsx`, `src/app/globals.css` (hanya tambah `--navbar-md`), `src/lib/navbar-breakpoint.ts` (satu helper baru), plus file test unit dan e2e navbar. File baru selain `src/lib/navbar-breakpoint.ts` dilarang. File yang TIDAK diubah tetapi perilakunya ikut diassert sebagai outside: `src/components/layout/BottomNav.tsx`, popup `SearchSuggest`, `ThemeToggle`, cart, profil, dan portal toast. Tidak ada impor lintas komponen baru antara Navbar dan file-file tersebut. Kontrak antar komponen murni DOM-level: elemen apapun di luar gabungan trigger dan panel yang bersangkutan adalah outside. Definisi ini mencegah scope-creep impor atau event bus baru.

Tidak ada body scroll-lock karena panel adalah dropdown. Scroll internal hanya via `overflow-y-auto` panel. Klaim tidak ada fetch atau DB-write di top-level module Navbar BUKAN asumsi. Hal ini diassert oleh unit cek AST yang didefinisikan di bawah, plus `npm run test` hijau sebagai G1. Cek grep string mentah dilarang karena tidak testable untuk top-level.

Cek AST normatif untuk side-effect, menggantikan grep string:

- Test memparse `src/components/layout/Navbar.tsx` sebagai AST, bukan grep substring.
- Larangan satu: tidak ada `ImportDeclaration` yang source-nya mengandung `prisma`, `@prisma/client`, `@/lib/prisma`, atau `@/lib/db`. Import `prisma` dalam bentuk apapun, termasuk dynamic import dengan string tersebut, menggagalkan test.
- Larangan dua: tidak ada `CallExpression` atau `AwaitExpression` top-level ke `fetch`, `prisma`, atau DB-write di scope modul. `fetch`, `signOut`, atau navigasi yang berada di dalam handler event, effect, atau fungsi yang didefinisikan di komponen adalah legal dan tidak menggagalkan test.
- Allowlist import eksplisit untuk `Navbar.tsx`: `react`, `next/link`, `next/navigation` (`usePathname`, `useSearchParams`), `next-auth/react` (`useSession`, `signOut`), `lucide-react` (`Menu`, `X`), komponen UI existing (`Button`), `SearchSuggest`, `ThemeToggle`, cart, profil, dan `src/lib/navbar-breakpoint.ts`. Import di luar allowlist ini menggagalkan test kecuali approval G2.

Sumber kebenaran breakpoint tunggal dan test-driven, menggantikan definisi ambigu sebelumnya:

- Token `md` didefinisikan sekali di `src/app/globals.css` pada blok `@theme`. Nilai tersebut diekspos ke runtime sebagai CSS var tunggal `--navbar-md`, yang nilainya sama dengan token `md`.
- Satu helper breakpoint di `src/lib/navbar-breakpoint.ts` adalah satu-satunya rujukan runtime untuk menyusun query media. Helper membaca nilai computed via `getComputedStyle` pada `documentElement` untuk var tersebut, memangkas whitespace, lalu menyusun query `min-width` dari nilai itu. Pembacaan via `matchMedia` langsung dengan literal, atau via literal duplikat di kode, dilarang. Literal `768px` atau `767px` hanya boleh muncul sebagai nilai turunan terdokumentasi di dokumen dan sebagai expected value pada test yang membaca computed terlebih dahulu.
- Helper adalah client-only. Helper hanya boleh dipanggil di dalam `useEffect` dengan guard `typeof window !== "undefined"` plus guard `document.documentElement` ada sebelum `getComputedStyle` dibaca. Pemanggilan helper saat render, di body komponen, atau di Server Component dilarang karena crash saat prerender atau SSR.
- Kontrak jsdom tanpa layout: test memmock `getComputedStyle` untuk mengembalikan nilai var yang sama, lalu mengassert helper memanggil `getComputedStyle` dan memakai nilai tersebut untuk membangun query. Test yang mengassert literal tanpa membaca mock computed dilarang.
- Tie-break deterministik: pada lebar tepat sama dengan nilai token, query `min-width` adalah inclusive sehingga desktop visible via `hidden md:flex` dan mobile hidden via `md:hidden`. Test boundary mengassert kedua sisi tie-break ini dari nilai computed yang sama, bukan dari dua literal terpisah.
- Otoritas tunggal visibilitas versus state: CSS (`hidden md:flex` dan `md:hidden`) hanya presentasi, JS breakpoint dari helper adalah otoritas boleh-terbuka. Trigger yang `hidden` di breakpoint aktif wajib `aria-expanded=false` plus `inert` dan tidak boleh mempertahankan `aria-expanded=true`. Saat hidrasi atau resize tepat di nilai token, bila CSS bilang desktop-visible sementara JS masih `breakpoint: "mobile"`, panel desktop tidak boleh terbuka dan trigger desktop tetap `aria-expanded=false` plus `inert`, dan sebaliknya.

Listener outside-click, touch fallback, Escape scoped, focusout, media-query, dan route-change masing-masing effect terpisah dengan cleanup sendiri dan guard SSR sehingga tidak ada mismatch hidrasi dan tidak ada listener leak.

```mermaid
flowchart TD
  A["Navbar render"] -- "mobile range" --> B["Mobile hamburger trigger"]
  A -- "desktop range" --> C["Desktop hamburger trigger"]
  B -- "activate" --> D["Mobile overflow panel"]
  C -- "activate" --> E["Desktop catalog panel"]
  D -- "close matrix" --> F["Both closed"]
  E -- "close matrix" --> F
  F -- "open other" --> D
  F -- "open other" --> E
```

Alur request dan interaksi: tidak ada aliran data jaringan baru. Aliran bersifat lokal yaitu status sesi dari Auth, pathname dari router, dan status breakpoint dari media-query menentukan trigger mana yang visible dan panel mana yang boleh terbuka. Membuka satu panel menutup yang lain. Matriks close terpadu mencakup Escape scoped, outside `pointerdown` atau `touchstart` fallback, `focusout` ke luar gabungan trigger dan panel, aktivasi item, route-change sesuai definisi di bawah, atau perubahan breakpoint.

```mermaid
sequenceDiagram
  participant U as User
  participant T as Trigger
  participant P as Panel
  participant R as Router
  U ->> T: activate with click or keys
  T ->> P: toggle panel open
  P ->> U: move focus to first item
  U ->> P: Escape or outside pointerdown
  P ->> T: close and return focus
  R ->> P: route change closes both
```

Definisi outside-click yang robust, menggantikan definisi satu-event rapuh:

- Listener primer adalah `pointerdown` pada `document` dalam fase capture. Fallback adalah `touchstart` pada `document` dalam fase capture dengan logika inside atau outside yang sama, untuk Safari iOS tanpa `pointerdown` konsisten. Kedua listener memakai handler close idempoten yang sama sehingga double-fire tidak toggle ulang. Tidak ada handler `click` ganda untuk close.
- Inside didefinisikan sebagai event yang path-nya memuat trigger atau panel yang bersangkutan. Deteksi memakai `composedPath` bila tersedia, dengan fallback rantai `contains` dari `event.target` bila `composedPath` undefined atau kosong. Fallback ini menutup lubang scrollbar overlay atau native yang path-nya tidak memuat panel di sebagian browser.
- Klik pada scrollbar panel adalah inside bila `target` adalah panel itu sendiri atau `contains` panel bernilai true, terlepas dari hasil `composedPath`. Portal toast, popup `SearchSuggest`, `ThemeToggle`, cart, profil, maupun `BottomNav` adalah outside dan menutup panel yang terbuka.
- Urutan event BottomNav guest tanpa route-change didefinisikan eksplisit untuk menghilangkan race: `pointerdown` capture (atau `touchstart` fallback) menutup panel terlebih dahulu, handler `click` BottomNav kemudian membuka toast portal. Pembukaan toast tidak membuka ulang panel. Status akhir yang diassert e2e adalah panel tertutup plus toast visible. Test tiga kasus outside memakai satu event primer `pointerdown` plus pengulangan `touchstart`: scrollbar tetap terbuka, toast portal tertutup, popup `SearchSuggest` tertutup.

Definisi scope `Escape`, menggantikan scope hilang sebelumnya:

- Listener `keydown` untuk `Escape` hanya dipasang saat salah satu panel terbuka (effect digate pada `openPanel !== null`), dan dilepas saat kedua panel tertutup atau saat unmount.
- Handler memeriksa `event.key === "Escape"` terlebih dahulu. Bila key bukan `Escape`, handler no-op. Bila `event.defaultPrevented` true (mis. `SearchSuggest` atau cart modal sudah menangani `Escape`), handler panel skip agar tidak mencuri `Escape` dari komponen lain.
- Saat panel menangani `Escape`, handler menutup panel, mengembalikan fokus ke trigger yang bersangkutan, lalu memanggil `event.stopPropagation` agar tidak double-close dengan listener modal atau search lain.

Model status fokus dan buka tutup bersifat eksklusif. Kedua panel tidak pernah terbuka bersamaan dalam kondisi apapun, termasuk SSR atau hidrasi di mana kedua tombol ada di DOM bersamaan. Otoritas JS menentukan panel mana yang boleh terbuka; panel yang trigger-nya `hidden` tidak boleh terbuka.

```mermaid
stateDiagram-v2
  [*] --> Closed
  Closed --> MobileOpen: open mobile
  Closed --> DesktopOpen: open desktop
  MobileOpen --> Closed: close matrix
  DesktopOpen --> Closed: close matrix
  MobileOpen --> DesktopOpen: open other closes first
  DesktopOpen --> MobileOpen: open other closes first
```

- Detail state ada di bawah diagram ini.
- `Closed` berarti kedua trigger `aria-expanded=false`, trigger `hidden` plus `inert`.
- `open other closes first` berarti set state atomik: tutup panel lama lalu buka panel baru, tidak pernah dua terbuka.
- `close matrix` berarti `Escape` scoped, outside pointer atau touch, `focusout`, aktivasi item, route-change, atau breakpoint change.

Definisi `focusout` dan fokus-return yang testable, menggantikan definisi ambigu sebelumnya:

- Handler `focusout` membaca `relatedTarget` terlebih dahulu. Bila `relatedTarget` null, handler menjadwalkan satu cek `requestAnimationFrame` terhadap `document.activeElement`. Keputusan close memakai target fokus baru tersebut. Close terjadi bila fokus baru berada di luar gabungan trigger dan panel yang bersangkutan.
- Kasus yang didefinisikan: `Tab` dari item terakhir ke elemen luar menutup tanpa menarik fokus kembali. `Shift+Tab` dari item pertama ke trigger tidak menutup via `focusout` karena trigger adalah inside, fokus bertahan di trigger. Fokus ke portal toast adalah outside sehingga menutup.
- Resize-close tidak memanggil `body.focus` secara eksplisit. Kontraknya: bila trigger lain menjadi visible di breakpoint baru, pindahkan fokus ke trigger visible tersebut. Bila tidak ada trigger visible lain, tutup tanpa mencuri fokus dan biarkan `document.activeElement` jatuh ke `body` secara alami via blur. Klaim tidak ada orphan `aria-expanded=true` diassert setelah flush handler plus satu frame, dengan `aria-expanded` false dan `document.activeElement` bukan elemen `hidden`, plus trigger `hidden` memiliki `inert`.

Definisi route-change close yang lengkap untuk Next 16:

- Effect close WAJIB memakai `usePathname()` untuk pathname dan `useSearchParams()` untuk query. Bentuk stabil yang diassert test adalah `const searchParams = useSearchParams()` lalu `const qs = searchParams.toString()`, dengan dependensi effect `[pathname, qs]`. Akses properti sync atas `searchParams` yang berbentuk `Promise`, atau memakai objek `searchParams` mentah sebagai dependensi sehingga close miss atau loop tiap render, dilarang.
- Navigasi yang mengubah pathname atau `qs` menutup kedua panel. Perubahan hash-only tanpa perubahan pathname atau `qs` tidak menutup. `replace` yang mengubah pathname atau `qs` menutup, `replace` identik tidak menutup.
- Aktivasi item yang tidak memicu route-change menutup via handler aktivasi itu sendiri, bukan menunggu `focusout` atau route-change. Contoh: `signOut` dengan `callbackUrl` ke `/` menutup panel saat diklik. Masuk gagal yang tidak berpindah rute menutup via handler aktivasi atau membiarkan panel terbuka hanya bila didefinisikan eksplisit di test, tidak boleh mengandalkan `focusout` implisit.

Sumber kebenaran daftar katalog Menu A dengan guard anti-drift, menggantikan snapshot tanpa sync:

- Snapshot statis di dokumen ini dan di `Navbar.tsx` tetap menjadi render aktual: Semua Parfum dengan `href="/parfum"`, gender Pria, Wanita, Unisex, accord Floral, Woody, Oriental, Gourmand, dan Directory Brand.
- Snapshot tersebut BUKAN otoritas taksonomi. Satu-satunya otoritas taksonomi yang dipin adalah `src/lib/parfum-taxonomy.ts` dengan import tunggal `import { GENDERS, ACCORDS, BRAND_DIRECTORY, NAV_TAXONOMY_EXCLUSIONS } from "@/lib/parfum-taxonomy"`. Penyebutan `parfum-service` atau schema validasi lain sebagai alternatif otoritas dicabut. Unit sync test WAJIB mengimpor dari path dan nama export tersebut dan mengassert setiap nilai `GENDERS`, `ACCORDS`, dan `BRAND_DIRECTORY` ter-cover di menu atau terdaftar di `NAV_TAXONOMY_EXCLUSIONS` yang berada di modul yang sama. Penambahan gender, accord, atau brand di modul kanonis tanpa update menu atau exclusion membuat test merah. Klausa `revalidateCatalog` hanya berlaku bila query publik terkait ditambah, dan tidak menggantikan sync test menu statis ini.

## Components and Interfaces

Trigger mobile `button[data-testid="hamburger-mobile"]`, `id="hamburger-mobile"`, `aria-expanded` true atau false, `aria-controls="panel-mobile"`, tanpa `aria-haspopup="menu"`, `aria-label` mempertahankan copy existing `Buka menu lainnya` saat tertutup dan `Tutup menu lainnya` saat terbuka. Ikon `Menu` saat tertutup dan `X` saat terbuka dengan prop ukuran 22 yang diassert unit via prop dan e2e via rect. Area sentuh diassert dua lapis: unit mengassert class `w-11 h-11` atau `min-w-[44px] min-h-[44px]`, e2e mengassert rect minimal 44 via `getBoundingClientRect`. Frasa padding ekuivalen tanpa ukuran tetap dilarang. Token teks hanya dari allowlist Overview. Visible hanya di bawah `md` via `md:hidden`; saat `hidden` di breakpoint desktop, trigger wajib `aria-expanded=false` plus `inert` sesuai otoritas JS di Architecture. Tie-break pada nilai token mengikuti definisi Architecture.

Trigger desktop `button[data-testid="hamburger-desktop"]`, `id="hamburger-desktop"`, `aria-expanded` true atau false, `aria-controls="panel-desktop"`, tanpa `aria-haspopup="menu"`, `aria-label` baru `Buka menu parfum` saat tertutup dan `Tutup menu parfum` saat terbuka sebagai item approval b. Ikon `Menu` dan `X` via klik dengan prop ukuran 22 yang diassert sama. Posisi menggantikan trigger `Link href="/parfum"` (`Navbar.tsx:50-56`). Token teks hanya dari allowlist Overview, memakai `text-text-muted` dan `hover:text-primary`. Area sentuh dua lapis sama seperti mobile. Visible hanya pada atau di atas `md` via `hidden md:flex`; saat `hidden` di breakpoint mobile, trigger wajib `aria-expanded=false` plus `inert`. Daftar keep dan remove: SHALL NOT menghapus, memindah, atau mengubah `ul` Notes dan Artikel (`Navbar.tsx:77-86`), Koleksi (`Navbar.tsx:87-96`), `SearchSuggest`, `ThemeToggle`, cart, profil, dan tautan desktop Kelola Situs di luar hamburger (`Navbar.tsx:107`).

Panel mobile `div[data-testid="panel-mobile"]`, `id="panel-mobile"`, `aria-labelledby="hamburger-mobile"`, tanpa `role="menu"`. Isi hanya Menu B: Notes ke `/notes`, Artikel ke `/artikel`, Brand ke `/brand`, plus kondisional Kelola Situs ke `/admin/parfum` khusus admin dan Masuk ke `/login` atau Keluar. Setiap tautan atau aksi langsung adalah link atau button biasa tanpa `role="menuitem"`. Styling hanya dari allowlist Overview memakai `bg-background`, `border-border`, `shadow-[var(--shadow-soft)]`, `rounded-lg`. Panel memakai `z-50 fixed` existing, `max-h-[calc(100dvh-4.5rem)] overflow-y-auto` dengan offset bawah sehingga tidak menutupi `BottomNav`; menaikkan z-index di atas `BottomNav` dilarang. Invariant rect bawah panel tidak melewati atas `BottomNav` adalah gate e2e pada 375px tanpa keyboard virtual. Kasus keyboard virtual terbuka adalah manual-check terdokumentasi karena Playwright tidak dapat membuka keyboard virtual, bukan pengganti gate. Close via outside memakai `pointerdown` capture plus fallback `touchstart` capture, dan via `Escape` scoped sesuai Architecture.

Panel desktop `div[data-testid="panel-desktop"]`, `id="panel-desktop"`, `aria-labelledby="hamburger-desktop"`, tanpa `role="menu"`. Isi hanya Menu A sesuai definisi sync di Architecture: Semua Parfum dengan `href="/parfum"`, gender Pria, Wanita, Unisex, accord Floral, Woody, Oriental, Gourmand, dan Directory Brand, disync ke `GENDERS`, `ACCORDS`, `BRAND_DIRECTORY` dari `@/lib/parfum-taxonomy` atau `NAV_TAXONOMY_EXCLUSIONS`. String `/href parfum` dilarang dan satu-satunya sumber kebenaran rute adalah `href="/parfum"` yang sama dengan yang diassert E2E. Setiap item adalah link biasa tanpa `role="menuitem"`. Styling item existing `NavDropdownItem` yaitu `text-sm text-text-muted hover:text-primary hover:bg-surface rounded-lg`; radius panel `rounded-2xl`. Panel dirender kondisional saat terbuka; class `group-hover:opacity-100` dan `group-focus-within:opacity-100` dihapus dan dilarang dipertahankan bahkan sebagai enhancement. Tidak ada klaim animasi opacity enter atau exit; hanya `transition-colors` untuk hover dan fokus. Klaim `transition-opacity duration-200` sebagai token transisi panel dilarang kecuali mount dua-tahap didefinisikan, yang di luar scope ini.

Kontrak keyboard dan fokus untuk kedua panel memakai pola disclosure non-modal, tanpa trap dan tanpa loop, tanpa kontrak arrow-key menu: buka via `Enter` atau `Space` memindah fokus ke item focusable pertama, yaitu tautan Notes pada mobile dan tautan Semua Parfum pada desktop. Tutup via `Escape` scoped atau outside `pointerdown` atau `touchstart` fallback mengembalikan fokus ke trigger yang bersangkutan. Listener `keydown` `Escape` hanya ada saat panel terbuka, memeriksa `event.key === "Escape"`, skip bila `event.defaultPrevented`, lalu `stopPropagation` setelah menangani. `Tab` dan `Shift+Tab` berpindah antar item dengan indikator fokus visible. `Shift+Tab` dari item pertama memindah fokus ke trigger dan tidak memicu close via `focusout`. `Tab` dari item terakhir memindah fokus keluar panel ke elemen focusable berikutnya dalam urutan DOM alami dan panel tertutup via `focusout` tanpa menarik fokus kembali, sehingga tidak ada kondisi orphan open dengan `aria-expanded=true` sementara fokus sudah di luar, diassert setelah flush plus satu frame. Tutup via aktivasi tautan yang memicu route-change dikecualikan dari fokus-return karena fokus mengikuti halaman baru. Penutupan akibat perubahan breakpoint mengikuti kontrak resize di Architecture dan tidak memanggil `body.focus`.

## Data Models

Tidak ada perubahan skema Prisma, migrasi, atau API. Model data bersifat view-model lokal yang diturunkan dari sesi Auth, pathname, query string stabil, dan breakpoint otoritatif JS.

```tsx
type SessionStatus = "loading" | "authenticated" | "unauthenticated";
type PanelId = "panel-mobile" | "panel-desktop" | null;

interface NavbarMenuState {
  openPanel: PanelId;
  breakpoint: "mobile" | "desktop";
  status: SessionStatus;
  role: "admin" | string | undefined;
}
```

- `breakpoint` berasal dari `src/lib/navbar-breakpoint.ts` dan adalah otoritas boleh-terbuka; CSS hanya presentasi.
- Query route-change adalah `qs` dari `useSearchParams().toString()`, bukan objek mentah.

Tabel kebenaran panel mobile menggantikan klaim parsial role bukan admin menjadi null:

| Kondisi | Kelola Situs ke admin parfum | Masuk ke login | Keluar |
|---|---|---|---|
| Guest unauthenticated | Tidak dirender di DOM, null bukan hidden CSS | `<Button variant="primary" asChild>` ke `/login` | Tidak dirender |
| Authenticated non-admin termasuk session tanpa role atau role undefined dari OAuth baru yang diperlakukan sebagai non-admin | Tidak dirender di DOM, null | Tidak dirender | Dirender dengan `text-danger hover:bg-danger/10` |
| Admin dengan role admin | Dirender | Tidak dirender | Dirender |
| Status loading | Tidak dirender | Tidak dirender | Tidak dirender, null atau skeleton |

Aturan tambahan: tautan desktop Kelola Situs di luar hamburger tidak diatur tabel ini dan tidak dipindah ke dalam panel desktop. Guest menekan Masuk menutup panel via handler aktivasi dan via route-change. Authenticated menekan Keluar memanggil `signOut` dengan `callbackUrl` ke `/` dan menutup panel via handler aktivasi, bukan menunggu route-change. Saat loading, desktop merender skeleton yang diassert test sama dengan perilaku existing (`Navbar.tsx:148-150`) dan mobile merender null atau skeleton yang diassert test sama dengan perilaku existing (`Navbar.tsx:245-256`); panel mana pun yang terbuka tidak merender Masuk, Keluar, atau Kelola Situs. Klaim perilaku skeleton di atas BUKAN bukti. Bukti adalah unit test loading yang hijau sebagai bagian G1.

## Error Handling

- Hidrasi dan SSR: `window.matchMedia` dan helper `src/lib/navbar-breakpoint.ts` hanya diakses di dalam `useEffect` dengan guard `typeof window !== "undefined"` plus guard `document.documentElement` sebelum `getComputedStyle` dibaca, sehingga render server tidak mismatch dan tidak crash saat prerender. Klaim tidak ada fetch atau DB-write diassert via cek AST sebagai bagian G1, bukan via inspeksi manual atau grep string.
- Listener leak: outside `pointerdown`, fallback `touchstart`, `focusout`, `keydown` `Escape` scoped, media-query, dan route-change masing-masing effect dengan cleanup `removeEventListener` atau unsubscribe. Listener `keydown` `Escape` wajib dilepas saat kedua panel tertutup. Uji unmount lalu dispatch `pointerdown` dan `touchstart` tidak boleh throw dan tidak boleh mengubah state; spy `removeEventListener` atau unsubscribe dipanggil saat unmount.
- Fokus nyangkut pada elemen hidden atau orphan open: penutupan via breakpoint mengikuti kontrak resize tanpa `body.focus` di Architecture, plus trigger `hidden` wajib `aria-expanded=false` plus `inert`. Penutupan via `Tab` keluar mengandalkan `focusout` dengan timing `relatedTarget` plus satu frame dan fokus dibiarkan pada tujuan tab yang sah. Fokus tidak pernah dibiarkan pada elemen `hidden` dan tidak pernah ada `aria-expanded=true` yang yatim setelah fokus keluar, diassert setelah flush plus frame dengan `document.activeElement` bukan elemen `hidden`.
- Status sesi belum final: loading merender null atau skeleton yang diassert test sama dengan existing, tidak ada Masuk, Keluar, atau Kelola Situs palsu sebelum status final, dan item kondisional yang benar dirender setelah status final tanpa reload.
- Kontras dark mode: hanya token allowlist Overview yang boleh dipakai. Tidak ada warna hardcode, radius di luar `rounded-lg` dan `rounded-2xl`, font baru, atau utility tombol baru. Klaim token sudah lolos kontras pada versi sebelumnya dicabut. Penggantinya adalah gate axe G1: kontras minimum 4.5 banding 1 untuk teks pada kedua tema via kontrol `ThemeToggle` produksi. Manipulasi langsung class dokumen tidak boleh menjadi satu-satunya cara toggle.
- Overlap `BottomNav` pada viewport sempit: panel mobile memakai `max-h` plus offset bawah; `BottomNav` tetap terlihat dan clickable pada 375px sebagai gate e2e tanpa keyboard virtual. Kasus keyboard-terbuka adalah manual-check terdokumentasi dengan alasan keterbatasan Playwright, bukan pengganti gate.
- Guest menekan item `BottomNav` yang memicu toast tanpa route-change: urutan normatif adalah `pointerdown` capture (atau `touchstart` fallback) menutup panel terlebih dahulu, lalu `click` membuka toast portal. Status akhir adalah panel tertutup plus toast visible. Toast portal itu sendiri juga outside.
- Regresi navigasi dan label: penghapusan teks visible `Parfum` dimitigasi navigasinya via item Semua Parfum dengan `href="/parfum"` di panel desktop, tetapi regresi label visible tetap merge-blocker item a yang butuh approval tertulis G2 dengan nomor artefak.

## Testing Strategy

Strategi dua lapis yaitu unit jsdom dan e2e Playwright, ditambah satu manual-check terdokumentasi untuk keyboard virtual mobile. Tidak ada gate yang hanya manual-check selain keyboard virtual.

Unit jsdom mencakup keyboard `Tab`, `Enter`, `Space`, `Escape` scoped, `focusout` dengan timing `relatedTarget` plus satu frame, atribut ARIA disclosure plus `inert` pada trigger `hidden`, `document.activeElement`, helper breakpoint via mock `getComputedStyle` dengan guard SSR, sync taksonomi dari `@/lib/parfum-taxonomy`, cek AST tanpa fetch atau DB-write top-level, dan unmount-cleanup untuk `pointerdown`, `touchstart`, dan `keydown`. Unit hanya assert class untuk ukuran sentuh yaitu `w-11 h-11` atau `min-w-[44px] min-h-[44px]` plus assert prop ukuran ikon 22; unit dilarang memakai `getBoundingClientRect` karena jsdom tidak punya layout. Unit menegaskan kecocokan `aria-controls` dengan `id` panel, perubahan `aria-expanded`, tidak adanya `role="menu"`, `role="menuitem"`, atau `aria-haspopup="menu"`, pemindahan fokus saat buka ke item pertama, pengembalian fokus saat `Escape` scoped atau outside `pointerdown` atau `touchstart` ke trigger, penutupan via `focusout` saat `Tab` dari item terakhir keluar panel sehingga `aria-expanded` menjadi false setelah flush plus frame, `Shift+Tab` dari item pertama ke trigger tanpa close, helper breakpoint membaca mock computed bukan literal dan hanya dipanggil di effect dengan guard, sync katalog mengimpor `GENDERS`, `ACCORDS`, `BRAND_DIRECTORY`, `NAV_TAXONOMY_EXCLUSIONS` dari `@/lib/parfum-taxonomy` dan gagal bila nilai kanonis bertambah tanpa update menu atau exclusion, cek AST menolak `ImportDeclaration` ke `prisma` dan menolak `CallExpression` top-level `fetch` atau DB-write sambil mengizinkan `fetch` atau `signOut` di dalam handler, listener `keydown` hanya terpasang saat panel terbuka dan memanggil `stopPropagation` setelah menangani `Escape` serta skip bila `defaultPrevented`, trigger `hidden` memiliki `aria-expanded=false` plus `inert`, dan lolos axe tanpa pola menu untuk navigasi. Unit juga menegaskan tabel kondisional: `queryByText` Kelola Situs null untuk guest, authenticated non-admin, dan role undefined, serta ada untuk admin. Unit menegaskan item Semua Parfum memakai `href="/parfum"` dan tidak ada string `/href parfum` di codebase. Semua unit adalah bagian `npm run test` pada G1.

E2E Playwright mencakup viewport 375px versus 1024px plus boundary dari nilai computed token `--navbar-md`, bukan literal duplikat. Test membaca nilai computed terlebih dahulu lalu memakai nilai itu untuk menyetel viewport boundary dan mengassert tie-break inclusive desktop plus otoritas JS dengan trigger `hidden` ber-`aria-expanded=false` plus `inert`. Pengukuran `getBoundingClientRect` untuk area sentuh minimal 44 dan prop ikon 22 hanya di e2e. Matriks close terpadu diuji di kedua panel: `Escape` scoped dengan `stopPropagation`, outside `pointerdown` capture dan fallback `touchstart` capture dengan deteksi `composedPath` plus fallback `contains` dan definisi portal dan scrollbar, `focusout` saat tab-out dengan assert setelah frame, aktivasi item termasuk aktivasi tanpa route-change seperti `signOut`, dan route-change dengan kasus pathname berubah menutup, `qs` berubah menutup, hash-only tidak menutup, dan `replace` identik tidak menutup. Uji outside wajib mencakup tiga kasus tiap event primer dan fallback: scrollbar panel tetap terbuka, klik toast portal tertutup, klik popup `SearchSuggest` tertutup, semuanya via `pointerdown` capture atau `touchstart` capture tanpa handler klik ganda untuk close, plus uji `Escape` tidak mencuri dari `SearchSuggest` atau cart modal saat `defaultPrevented`. E2E mobile mencakup skenario buka panel lalu klik `BottomNav` Keranjang sehingga status akhir adalah panel tertutup plus toast muncul sesuai urutan normatif. E2E desktop mencakup klik Semua Parfum berpindah ke `/parfum` sebagai satu-satunya sumber kebenaran rute dan panel menutup. E2E resize mencakup buka pada 375px lalu ubah ke 1024px dan sebaliknya sehingga kedua panel tertutup, kedua ikon reset ke `Menu`, tidak ada dua panel terbuka, trigger `hidden` ber-`aria-expanded=false` plus `inert`, dan `document.activeElement` bukan elemen `hidden` tanpa memanggil `body.focus`. E2E route-change mencakup buka panel lalu navigasi pathname atau `qs` sehingga panel tertutup. E2E mobile sempit 375px mencakup `max-h` plus offset terpasang dan `BottomNav` tetap terlihat dan clickable tanpa keyboard virtual.

Kedua tema light dan dark diuji eksplisit melalui kontrol `ThemeToggle` produksi; manipulasi langsung class dokumen tidak boleh menjadi satu-satunya cara toggle karena tidak mencerminkan implementasi produksi. Axe contrast minimum 4.5 banding 1 untuk teks pada kedua tema, dan laporan axe adalah bagian G1.
