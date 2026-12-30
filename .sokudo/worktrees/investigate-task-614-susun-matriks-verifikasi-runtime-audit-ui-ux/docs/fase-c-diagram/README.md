# Fase C Master Draw.io: Fragrance de la Vie

Folder ini berisi kandidat dokumentasi Fase C yang semula diturunkan dari baseline `abc13df150ad9f00d72afd06850118d7c270cb3f`, lalu dikoreksi kembali pada TASK-600 terhadap committed HEAD `245a36745988605c2a79f5b67345ca78e87cd6a0`. Bukti source, struktur, dan kontrak semantik A05/A08 sudah diperiksa. Keterbacaan visual tetap `UNCHECKED` karena editor atau renderer diagrams.net resmi tidak tersedia pada sesi koreksi.

## Deliverable

- [`diagram-sistem.drawio`](./diagram-sistem.drawio): satu master native editable, bukan raster pengganti.
- [`pseudocode.md`](./pseudocode.md): 36 algoritma Indonesia dan mapping 44 use case.
- [`finalization-report.md`](./finalization-report.md): baseline, temuan per halaman, command aktual, status, dan handoff.
- [`validate.py`](./validate.py): validator standard-library untuk struktur, inventaris, keterlacakan, link, sitasi source, serta kontrak node dan connector A05/A08.

## Inventaris master

Master mempertahankan 15 halaman dalam urutan berikut:

1. `00 Indeks dan Keterlacakan`
2. `A01 Registrasi, Login, Logout, dan Profil`
3. `A02 Hak Akses dan Administrasi Akun`
4. `A03 Katalog, Koleksi, dan Detail Parfum`
5. `A04 Checkout Online dan Perhitungan Pengiriman`
6. `A05 Pembayaran dan Webhook Midtrans`
7. `A06 Pemrosesan dan Pelacakan Pesanan Online`
8. `A07 Transaksi Offline Kasir`
9. `A08 Stok, Pemasok, PO, dan Penerimaan Barang`
10. `A09 Artikel, Review, dan Pelaporan`
11. `C01 Kelas Auth dan User`
12. `C02 Kelas Katalog dan Review`
13. `C03 Kelas Cart, Order, Payment, dan Shipping`
14. `C04 Kelas Inventory, Supplier, dan Purchase Order`
15. `C05 Batas Layanan dan Sistem Eksternal`

Setiap halaman memakai A4 landscape `1169 × 827`. Halaman aktivitas memakai lane `Aktor`, `Page/Component`, `API Route`, `Service`, `Prisma/PostgreSQL`, dan `External System`. Semua bentuk dan connector tetap berupa `mxCell` serta `mxGeometry` native.

## Sumber kanonik

- `docs/analisis/use-case/Use_Case_Lengkap_44.docx`
- `docs/analisis/use-case/Matriks_Keterlacakan_UseCase_DFD.xlsx`
- `src/app/**`, `src/components/**`, dan `src/lib/**`
- `prisma/schema.prisma`

DOCX, spreadsheet, diagram use case, DFD, source aplikasi, schema, migration, database, dependency, dan CI tidak diubah oleh paket ini.

## Kebijakan evidence

- `VERIFIED FROM SOURCE`: route, component, service, model, guard, atau boundary ditemukan langsung pada source baseline.
- `INFERRED FROM SOURCE`: hubungan dirangkum dari beberapa bukti source tanpa satu jalur implementasi langsung.
- `UNCHECKED`: implementasi kanonik tidak ditemukan atau pemeriksaan membutuhkan fasilitas yang tidak tersedia.

Mapping akhir berisi 43 `VERIFIED FROM SOURCE`, 0 `INFERRED FROM SOURCE`, dan 1 `UNCHECKED`. Use case chatbot `S3-7-A` tetap `UNCHECKED`; keberadaan folder atau file nonkanonik tidak dipakai untuk mengarang jalur aktivitas.

## Koreksi terhadap kandidat sebelumnya

- A01 sekarang menunjukkan hash token disimpan sebelum email reset dipanggil secara fire-and-forget dengan catch lokal. Respons request tetap generik `{ ok: true }`.
- A02 sekarang membatasi administrasi akun pada owner. Sesi hilang menghasilkan 401, sedangkan role bukan owner menghasilkan 403.
- A05 memisahkan verifikasi payload/signature di route dari `processMidtransNotification`. Signature valid baru masuk ke transaksi service, lalu Order dikunci dengan `FOR UPDATE`.
- A05 menempatkan guard order missing atau non-`PENDING_PAYMENT` setelah lock dan sebelum gross. Gross termasuk ongkir server; PaymentLog, first-write transaction ID, dan transisi tetap atomik. Webhook tidak mengurangi stok kedua kali.
- A07 sekarang menjalankan idempotency lalu memanggil `createOrder` langsung. `calculatePosTotals` dan `PosError` tidak dimodelkan sebagai jalur create.
- Cash POS disimpan sebagai `PAID` beserta dua history di dalam transaksi create. Non-cash tetap `PENDING_PAYMENT` dengan expiry dua jam.
- A08 memeriksa `requestId` sesudah lock dan sebelum mutasi. Replay untuk PO yang sama menghasilkan 200 tanpa menambah stok, requestId milik PO lain menghasilkan 409, dan receipt baru menghasilkan 201 setelah mutasi atomik.
- A03, A06, dan A09 dipertahankan setelah inspeksi source. Alur A04 tidak berubah, tetapi source note diperbarui; A08 berubah pada semantik replay.
- C01 menjelaskan model `Session` sebagai relasi schema, sedangkan runtime Auth.js memakai strategi JWT.
- C02 memperbaiki rentang source `Brand` dan `Note`. Tidak ada FK atau connector fiktif Article-Review.

Perbedaan requirement yang belum diimplementasikan, seperti pembatalan purchase order setelah penerimaan parsial, dicatat sebagai gap. Diagram tidak menutupinya dengan perilaku fiktif.

## Batas class dan service

Model Prisma ditampilkan sebagai entitas persisten. Fungsi TypeScript, service, DTO, route, dan provider eksternal tetap diberi batas yang berbeda. C03 memisahkan `Order`, `OrderItem`, `PaymentLog`, `IdempotencyKey`, dan `OrderStatusHistory`. C04 memisahkan `PurchaseOrder`, `PurchaseOrderItem`, `GoodsReceipt`, `GoodsReceiptItem`, dan `StockMovement`.

Nama tabel fisik mengikuti `@@map`, misalnya `orders`, `payment_logs`, `purchase_orders`, dan `goods_receipts`. Snapshot checkout dari cart atau alamat ke order ditulis sebagai tanggung jawab service, bukan connector FK.

## Validasi kandidat

Jalankan dari root repository:

```sh
python3 docs/fase-c-diagram/validate.py --self-test
```

Output aktual pada kandidat sebelum review independen:

```text
PASS: phase-c candidate validation
pages=15
native_cells=419
native_connectors=98
a4_landscape=15/15
raster_dependencies=0
algorithms=36
canonical_use_cases=44
index_rows=44
mapping_rows=44
evidence_status=43_verified,0_inferred,1_unchecked
source_references=94
source_paths=70
markdown_links=55
visual_render=UNCHECKED
```

Validator membandingkan ID dan nama kanonik pada DOCX serta kolom ID spreadsheet, memeriksa indeks dan mapping tepat sekali, lalu mencocokkan setiap link mapping dengan use case, halaman aktivitas, identitas algoritma, dan anchor yang dideklarasikan pada bagian algoritma. Validator juga memvalidasi path, simbol, dan rentang baris terhadap baseline serta memeriksa page ID/nama/order, A4 landscape, parent/source/target, native geometry, dan ketiadaan raster. Pemeriksaan semantik khusus memastikan A05 memiliki jalur route signature menuju transaction/lock, lalu guard/gross dan mutasi; A08 harus memisahkan replay PO sama 200, PO lain 409, serta membatasi mutasi stok pada jalur receipt baru sebelum hasil 201.

Opsi `--self-test` membuat salinan sementara yang sengaja merusak inventaris halaman, relasi mapping halaman/algoritma, path sitasi source, target connector, batas signature/transaction A05, dan outcome replay A08. Keenam fixture ditolak dengan pesan kegagalan yang sesuai sebelum kandidat positif dinyatakan PASS. File sementara dihapus setelah pemeriksaan.

## Handoff visual

Review visual resmi sudah dijalankan dengan Draw.io Desktop `v32.6.1` dan seluruh 15 halaman diekspor serta diperiksa pada skala 2. Artefak PNG stabil berada di [`visual/`](./visual/), hash-nya di [`visual/sha256.txt`](./visual/sha256.txt), dan matriks inspeksi lengkap di [`visual-review.md`](./visual-review.md).

Temuan layout yang terbukti diperbaiki terbatas pada indeks traceability, routing label A05, serta routing relasi class C01/C02. Master tetap editable, native, berurutan, dan A4 landscape. Review ini tidak membuktikan runtime aplikasi, provider eksternal, chatbot kanonik, atau screenshot UI lama.

## Audit dan review

Audit historis TASK-572 tetap berada pada `anti-slop/audit-008-2026-11-01.md`. Audit koreksi TASK-600 dicatat terpisah pada `anti-slop/audit-009-2026-11-01.md`, dengan fokus pada label natural, klaim berbukti, dan batas visual yang jujur. Review independen menilai kandidat yang sama setelah validasi gabungan. Hasil worker tetap menunggu keputusan Merge atau Discard pengguna pada kartu.
