# Checkpoint revisi TASK-200, 8 Oktober 2026

Acceptance belum lengkap: bukti desktop masih tertahan oleh pengaturan viewport runner. Ini checkpoint pekerjaan, bukan deklarasi selesai atau readiness produksi.

Baseline: `2f50d95730bb491a310789f00a0bdc0dc714e358`. HEAD saat revisi dimulai: `9cdb41c38726e39e07d06cb10c945d4051c1628a`, status bersih. Source penghapusan WhatsApp dan test polling pada commit itu dipertahankan tanpa perubahan tambahan.

## Perbaikan sesuai review

- AGENTS.md dipulihkan byte-for-byte dari baseline setelah server verifikasi dihentikan. `git diff 2f50d957 -- AGENTS.md` kosong, exit 0. Dokumen aktif existing lainnya, termasuk kontrak chatbot, corpus, plan, evidence dan audit lama, tidak diubah.
- Flow guest sebelumnya diganti flow mobile dan desktop terpisah. CTA digulir ke viewport; wrapper ScrollReveal ditunggu hingga opacity 1; screenshot menunggu animasi. Tombol dipilih dengan selector unik (`nth-of-type(1)` untuk keranjang, `nth-of-type(2)` untuk koleksi). Navigasi login wajib mencapai `#login-email` dan teks login; pemeriksaan `h1` generik tidak cukup.
- Toast keranjang pertama ditutup dan dipastikan hilang sebelum klik MobileBuyBar, sehingga toast lama tidak dapat menjadi bukti klik kedua.
- Kedua flow valid menurut Sokudo: mobile 40 langkah, desktop 36 langkah, diagnostics kosong. Semua assertion tetap wajib; tidak ada optional, retry, suppression atau skip yang ditambahkan.

## Bukti UI yang dapat dipakai

Run mobile `670b02bd-5a2b-4bb1-886e-c83b86d5cb04`: passed, 40/40 langkah. Hasil asli: `tasks/e2e-task-200-revision-mobile.json`. Enam screenshot `tasks/task200-mobile-*-revision.png` berukuran 394×762 telah dilihat langsung: tiga CTA terlihat tanpa WhatsApp; keranjang utama dan MobileBuyBar memberi toast baru; anchor review mencapai composer; login review dan klik koleksi mencapai form login. MobileBuyBar terlihat utuh pada viewport ini.

Server dijalankan dari worktree ini pada port 3200, Next 16.3.5 Webpack. Env proses membatasi PostgreSQL ke READ ONLY dan menonaktifkan provider Google untuk fallback login lokal yang deterministik. `.env` tidak diedit. Probe asli membuktikan `fragrance_dev`, `transaction_read_only=on`, serta kedua Google key tidak ada pada env proses server. Tidak melakukan login, penyimpanan koleksi, pengiriman review, install, generate, migration, seed atau mutasi DB. Bukti ini terbatas pada interaksi tamu, bukan OAuth atau operasi setelah login.

Run mobile pendahuluan bukan bukti acceptance: screenshot pada run `b9faf88a-5696-4d66-8db7-1c267d40fa94` masih kosong saat animasi; run `641740fb-a833-400a-9781-d7522ba47630` memakai selector terlalu luas yang mengklik keranjang ketika ingin mengklik koleksi. Kedua kelemahan diperbaiki pada flow final. Screenshot 319×762 juga menunjukkan MobileBuyBar existing terpotong pada lebar tersebut; komponen itu tidak diubah tiket ini.

## Desktop yang belum terpenuhi

Run `b861065d-28eb-4004-a326-10b24feed02d`: failed pada assertion breakpoint `nav ul.hidden.md\:flex`, sebelum pemeriksaan fitur. Runner masih memakai viewport mobile. Hasil asli dan screenshot: `tasks/e2e-task-200-revision-desktop.json`, `tasks/ui-task-200-revision-desktop-viewport-fail.png`.

Tool browser/viewport tidak tersedia pada sesi ini. Sokudo e2e_validate menolak `setViewport` sebagai unknown-command. Probe shortcut zoom tervalidasi secara schema tetapi e2e_run menolak `Control+-` sebagai unknown key (run `4a539dc1-c4a3-42f4-8a33-4512812c2a9d`, JSON disimpan); probe tersebut tidak disimpan sebagai flow suite. Tidak memakai runner pengganti dan tidak melemahkan assertion desktop. Pengaturan viewport desktop melalui Browser Sokudo masih diperlukan sebelum run desktop dapat dinyatakan lulus.

## Pemeriksaan kode

Command/output/exit asli tersedia di `tasks/evidence-task-200-revision-2026-10-08.txt`: `npx tsc --noEmit` exit 0; lint terfokus exit 0; unit polling/order dan checkout ONLINE 2 file, 14 test passed, exit 0. Coverage polling/order dan pembayaran dipertahankan. Vite memberi warning existing; warning tidak disembunyikan.

`lsp_diagnostics` dipanggil dua kali dengan path absolut page parfum dan test polling. Kedua hasil identik: `diagnostics did not arrive in time` untuk kedua file. Tidak ada klaim LSP bersih; TypeScript CLI lulus tidak menggantikan hasil LSP yang belum tersedia.

## Audit antislop pada revisi

Antislop digunakan selama pengerjaan dan audit akhir sesuai jawaban owner. Design Read tetap detail parfum monokrom Cormorant/DM Sans existing, ENERGY 1 / RHYTHM 2 / MOTION 2. Alasan layout: mempertahankan flex-wrap dan prioritas keranjang mencegah slot kosong setelah CTA WhatsApp dicabut.

- R-02/R-15/R-16/R-17/R-18/R-23/R-24/R-28/R-33/R-36/R-38 PASS pada diff: tidak menambah copy generik, klaim, aset, navigasi, FAQ, atau dekorasi; satu komentar Indonesia menjelaskan prioritas pembelian.
- Purpose-Gate/R-31/Liveliness PASS pada diff: mempertahankan susunan, palet, tipografi dan gerakan existing sesuai scope penghapusan owner.
- R-26/C-2 PASS untuk interaksi tamu mobile yang diuji: hasil 40/40 disertai screenshot CTA, toast, review dan login.
- R-03/C-4 PASS terbatas pada screenshot mobile 394×762; bukan jaminan semua breakpoint. Masalah 319×762 dicatat di atas.
- R-35/C-4 BLOCKED untuk desktop: belum ada run sukses atau screenshot desktop. Delivery gate TASK-200 masih tertahan.
- Contrast, keyboard, seluruh state dan kedua theme existing bukan hasil audit runtime revisi ini; tidak mengekstrapolasi PASS diff menjadi audit seluruh aplikasi.

Lanjutkan dengan viewport desktop nyata (usulan 1280×900), jalankan flow desktop yang sudah valid, lalu review acceptance. Audit pembayaran sandbox tetap checkpoint terpisah.
