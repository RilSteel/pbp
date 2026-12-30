# TASK-200: penghapusan tanya produk via WhatsApp

Tanggal: 8 Oktober 2026. Base SHA: `2f50d95730bb491a310789f00a0bdc0dc714e358`.

Implementasi source selesai; acceptance verifikasi desktop/mobile belum terpenuhi.

Halaman detail parfum sekarang menyediakan keranjang, koleksi, dan tautan review tanpa CTA tanya produk via WhatsApp. Import helper/MessageCircle, warning konfigurasi pada halaman ini, dan helper tanpa caller dihapus. Target `pdp-hero-cta`, komponen dan props MobileBuyBar, serta komponen review dipertahankan.

Test yang mewajibkan keberadaan helper dihapus sesuai scope ticket. Sepuluh test polling/order tetap ada, termasuk larangan link WA pada order, fallback order legacy, dan POST Midtrans dengan Idempotency-Key. Empat test checkout tidak berubah. Tidak ada skip, suppress, atau pengurangan assertion polling/pembayaran.

Kontak, retur, env WA, email legacy, dan pembayaran tidak diubah. Pencarian dokumen tracked tidak menemukan janji CTA tanya produk; kontrak chatbot existing dipertahankan. Dokumen/corpus/plan PM pada attachment tidak tersedia di worktree awal ini, sehingga laporan implementasi menggunakan nama terpisah dan tidak menimpa arsipnya. Next dev memperbarui blok generated AGENTS.md; blok ini dipertahankan sesuai instruksi AGENTS terbaru dari user.

## Bukti source dan pemeriksaan

- `npx tsc --noEmit`: output kosong, exit 0.
- `npm run lint -- 'src/app/(storefront)/parfum/[slug]/page.tsx' tests/unit/order-detail-polling.test.ts`: exit 0.
- `npm run test:unit -- tests/unit/order-detail-polling.test.ts tests/unit/checkout-online-payment.test.ts`: 2 file, 14 test passed, exit 0. Warning konfigurasi Vite tetap tercatat, tidak disuppress.
- `git grep` caller pada HEAD hanya menemukan page, definisi helper, dan test obsolete. Pencarian source/test setelah perubahan kosong, exit 1 (tidak ada match).
- HTTP lokal halaman `9pm-100ml` sebelum recovery: 200. Pemeriksaan HTML server memeriksa hilangnya CTA/link WA dan keberadaan target CTA/review. Request ulang setelah kedua run gagal timeout (HTTP 000, curl exit 28); kesehatan server akhir tidak dapat diklaim. Ini bukti SSR awal, bukan bukti interaksi browser.
- `lsp_diagnostics` dipanggil tiga kali untuk page dan test; semua mengembalikan `diagnostics did not arrive in time`. Tidak ada hasil LSP bersih yang dapat diklaim.
- Review independen source: tidak ada temuan blocking; caller, coverage polling/pembayaran, target MobileBuyBar, dan batas kontak/retur diperiksa.

Output command, exit, SHA, environment dan hasil runner disimpan di [evidence](evidence-task-200-implementation-2026-10-08.txt).

## Bukti Sokudo dan batasnya

Discovery awal hanya menemukan empat flow profil. Flow baru divalidasi inline sebelum ditulis. Discovery runner tidak membaca worktree tersembunyi; path worktree ditolak dengan `escapes every e2e/ directory`. Salinan sementara dengan nama khusus ditempatkan di e2e root workspace untuk menjalankan flow yang sudah divalidasi, kemudian dibersihkan.

1. Run `a6c091dd-ba61-4c60-8188-e2a0f0496a11`: assertion nama produk, ketiadaan WA, dan keberadaan kontrol keranjang/koleksi berhasil. Klik keranjang dilaporkan berhasil oleh runner, tetapi assertion pesan login gagal (`no element matched within 17000ms`). Screenshot memperlihatkan konten utama tidak terlihat. Tidak menganggap keberhasilan tap sebagai bukti handler bekerja. [Hasil asli](e2e-task-200-attempt-1.json), [screenshot](ui-task-200-attempt-1-fail.png).
2. Retry terarah memindahkan pemeriksaan review sebelum klik keranjang dan menggunakan selector toast dari markup Sonner. Assertion keranjang dipertahankan. Run `46641d53-84cd-476d-9bc9-1bc02088bfc9` gagal di `launchApp`: `CDP timeout waiting for 'Page.navigate'`. Langkah selanjutnya ditandai skipped oleh runner akibat kegagalan, bukan lewat perubahan flow untuk melewati test. [Hasil asli](e2e-task-200-attempt-2.json), [screenshot](ui-task-200-attempt-2-fail.png).

Field viewport pada percobaan pertama lolos validator tetapi tidak menghasilkan ukuran yang diminta; screenshot aktual 319×762. Field itu dihapus dari flow final dan flow diberi nama guest, bukan desktop/mobile. Flow final 13 langkah valid, tetap menuntut pesan login dan target review. Tidak ada bukti lulus desktop, mobile, scroll MobileBuyBar, mutasi keranjang/koleksi, atau pengiriman review. Tidak ada klaim bahwa penyebab kegagalan adalah regresi source maupun bug runner yang sudah dipastikan.

Server berasal dari worktree ini, Next 16.3.5. Turbopack gagal mencari dependency induk; pengujian menggunakan `npm run dev -- --webpack --port 3200 --hostname 127.0.0.1`, opsi dari panduan CLI lokal. Runtime menggunakan DB lokal `fragrance_dev` dengan connection options dan PGOPTIONS `default_transaction_read_only=on`, dibuktikan probe dan environment proses. Hanya guest diuji. Tidak melakukan install, generate, migrasi, seed, login, checkout, atau perubahan DB. Override sandbox pada proses dev tidak membuktikan konfigurasi pembayaran; audit pembayaran sandbox tetap checkpoint berikutnya.

## Checkpoint berikutnya

Pulihkan diagnostik LSP serta kendali viewport/navigasi Sokudo, kemudian ulang flow guest dan pengujian desktop/mobile. Investigasi konten tidak terlihat dan kegagalan pesan login menggunakan bukti runner; jangan menghapus assertion untuk mendapat hijau. Pengujian mutasi terautentikasi memerlukan environment test terverifikasi dan bukan bagian dari bukti READ ONLY ini. TASK-200 masih memerlukan bukti UI sebelum seluruh acceptance dapat dinyatakan lulus.
