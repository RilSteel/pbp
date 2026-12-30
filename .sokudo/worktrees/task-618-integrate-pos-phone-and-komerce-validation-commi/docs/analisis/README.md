# Dokumen analisis Fragrance de la Vie

Status: **DRAFT**. Belum direview dosen atau tim. Disiapkan 18 Oktober 2026, diperbarui setelah audit Langkah 1B.

## Isi

| Berkas | Fungsi |
|---|---|
| kebutuhan/Fragrance_de_la_vie_Fase_B-2_diperbaiki.docx | Fase A dan B: bisnis model, kebutuhan user (B.2), kebutuhan fungsional (B.3), non-fungsional (B.4), use case bisnis (B.5 A) |
| use-case/Use_Case_Lengkap_44.docx | 44 deskripsi use case aplikasi (kode S-x-y), berurutan per diagram |
| use-case/Matriks_Keterlacakan_UseCase_DFD.xlsx | Pemetaan use case, kebutuhan B.3, diagram, dan kotak bagan berjenjang |
| use-case/diagram/*.drawio | 11 diagram use case aplikasi |
| dfd/fragrance-dfd_revisi_B.drawio | Bagan berjenjang (struktur proses), bukan DFD |
| dfd/DFD_Level_0.drawio | DFD Level 0: 9 entitas, 7 proses, 8 data store, 75 aliran |
| dfd/Diagram_Konteks.drawio | Diagram konteks. Belum disinkronkan dengan DFD Level 0 |

Berkas 03-coverage-matrix.md sampai 06-readiness.md di folder ini adalah dokumen perencanaan lain. Bukan sumber kebutuhan atau use case.

## Hal yang perlu diketahui pembaca

- Angka 44 adalah hitungan dokumentasi, bukan bukti implementasi. Kolom "Deskripsi ditulis" pada matriks hanya menunjukkan bahwa deskripsinya sudah ada.
- Deskripsi use case ditulis dari kode snapshot awal ditambah target kebutuhan. Status implementasi belum diaudit. Beberapa use case yang ditulis sebagai target (resi, notifikasi status, konfirmasi diterima) ternyata sudah ada implementasinya di kode terbaru.
- Login dan logout dipisah: B.3 memuat S3-1-F (login) dan S3-1-G (logout).
- Keputusan yang masih terbuka: (1) apakah tetap 44 use case atau diringkas, menunggu konfirmasi dosen, (2) penggunaan aktor pendukung (Midtrans, RajaOngkir, Layanan Email, Layanan Penyimpanan Gambar, Google, Sistem Chatbot AI) menurut dosen.
- Kebutuhan B.3 adalah sumber kebutuhan fungsional. docs/scope-1-semester.md hanya peta modul dan batas chatbot.
- Alur chatbot pada use case S3-7-A dan DFD (F71 sampai F75) masih asumsi dan perlu dicocokkan dengan tim sistem cerdas.
