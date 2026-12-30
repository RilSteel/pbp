# Visual review Fase C master

Tanggal review: 1 November 2026 (Asia/Jakarta)

## Tool dan provenance

Ekspor dilakukan dengan Draw.io Desktop resmi dari `jgraph/drawio-desktop`, release `v32.6.1`, Linux x86_64 AppImage. Artefak sementara tidak disimpan di repository.

- Sumber: `https://github.com/jgraph/drawio-desktop/releases/tag/v32.6.1`
- Asset: `drawio-x86_64-32.6.1.AppImage`
- Upstream SHA-256: `b0b9f76756be5de5b93286e61713f6832956082ff22dd3ad59c2d62eb9eec932`
- Verifikasi lokal: `sha256sum -c` exit 0; `draw.io --version` menghasilkan `draw.io 32.6.1`.
- CLI yang dipakai:

  ```sh
  drawio --no-sandbox --disable-gpu --disable-software-rasterizer \
    --disable-update --export --page-index N --format png --size page \
    --scale 2 --theme light --output docs/fase-c-diagram/visual/<nama>.png \
    docs/fase-c-diagram/diagram-sistem.drawio
  ```

Semua output berukuran `2340 × 1656` PNG, sesuai halaman A4 landscape yang diekspor pada skala 2. Hash setiap output dicatat pada [`visual/sha256.txt`](./visual/sha256.txt).

## Matriks inspeksi

| Halaman | Artifact | Teks terbaca | Clipping/overlap | Connector, arah, label | Hasil | Evidence |
|---|---|---|---|---|---|---|
| `00` Indeks dan Keterlacakan | [`00-indeks-keterlacakan.png`](./visual/00-indeks-keterlacakan.png) | Ya pada skala 2; indeks padat tetapi setiap row terbaca | Tidak ada teks keluar halaman setelah font trace diperkecil | Dua kolom traceability konsisten; status chatbot terlihat | PASS | Ekspor + inspeksi readable-scale |
| `A01` Registrasi, Login, Logout, dan Profil | [`A01-registrasi-login-logout-profil.png`](./visual/A01-registrasi-login-logout-profil.png) | Ya | Tidak ada | Alur validasi, persistensi, dan best-effort email terbaca | PASS | Ekspor + inspeksi readable-scale |
| `A02` Hak Akses dan Administrasi Akun | [`A02-hak-akses-administrasi-akun.png`](./visual/A02-hak-akses-administrasi-akun.png) | Ya | Tidak ada | Jalur owner/unauthorized dan status 401/403 terbaca | PASS | Ekspor + inspeksi readable-scale |
| `A03` Katalog, Koleksi, dan Detail Parfum | [`A03-katalog-koleksi-detail-parfum.png`](./visual/A03-katalog-koleksi-detail-parfum.png) | Ya | Tidak ada | Jalur baca/mutasi dan media boundary terbaca | PASS | Ekspor + inspeksi readable-scale |
| `A04` Checkout Online dan Perhitungan Pengiriman | [`A04-checkout-perhitungan-pengiriman.png`](./visual/A04-checkout-perhitungan-pengiriman.png) | Ya | Tidak ada | Idempotency sebelum create dan stock decrement server-side terbaca | PASS | Ekspor + inspeksi readable-scale |
| `A05` Pembayaran dan Webhook Midtrans | [`A05-pembayaran-webhook-midtrans.png`](./visual/A05-pembayaran-webhook-midtrans.png) | Ya setelah re-render | Tidak ada setelah routing label diperbaiki | Signature route → transaction/lock → guard/gross → atomic transition terbaca; error labels tidak lagi menimpa node | PASS | Re-render + inspeksi central routing |
| `A06` Pemrosesan dan Pelacakan Pesanan Online | [`A06-pemrosesan-pelacakan-pesanan.png`](./visual/A06-pemrosesan-pelacakan-pesanan.png) | Ya | Tidak ada | Guard status, resi SHIPPED, history, dan print terbaca | PASS | Ekspor + inspeksi readable-scale |
| `A07` Transaksi Offline Kasir | [`A07-transaksi-offline-kasir.png`](./visual/A07-transaksi-offline-kasir.png) | Ya | Tidak ada | POST POS, cash PAID atomik, non-cash pending, dan print terbaca | PASS | Ekspor + inspeksi readable-scale |
| `A08` Stok, Pemasok, PO, dan Penerimaan Barang | [`A08-stok-pemasok-po-penerimaan.png`](./visual/A08-stok-pemasok-po-penerimaan.png) | Ya | Tidak ada | Replay PO sama 200, PO lain 409, receipt baru 201 terbaca | PASS | Ekspor + inspeksi readable-scale |
| `A09` Artikel, Review, dan Pelaporan | [`A09-artikel-review-pelaporan.png`](./visual/A09-artikel-review-pelaporan.png) | Ya | Tidak ada | Review/report flow dan chatbot UNCHECKED terbaca | PASS | Ekspor + inspeksi readable-scale |
| `C01` Kelas Auth dan User | [`C01-kelas-auth-user.png`](./visual/C01-kelas-auth-user.png) | Ya setelah re-render | Tidak ada; semua jalur memakai koridor di bawah/antar-class | Label relasi tidak lagi menimpa isi `User`, `Account`, atau `Session` | PASS | Re-render + inspeksi class-relations |
| `C02` Kelas Katalog dan Review | [`C02-kelas-katalog-review.png`](./visual/C02-kelas-katalog-review.png) | Ya setelah re-render | Tidak ada setelah relasi diarahkan melalui gap class | Relasi Brand/Parfum/Variant/Note/Review terbaca tanpa overlap | PASS | Re-render + inspeksi class-relations |
| `C03` Kelas Cart, Order, Payment, dan Shipping | [`C03-kelas-cart-order-payment-shipping.png`](./visual/C03-kelas-cart-order-payment-shipping.png) | Ya setelah re-render | Tidak ada; jalur Order→* berada pada gap antar-row | Relasi order, idempotency, payment log, dan history terbaca tanpa melewati kelas non-endpoint | PASS | Re-render + inspeksi class-relations |
| `C04` Kelas Inventory, Supplier, dan Purchase Order | [`C04-kelas-inventory-supplier-po.png`](./visual/C04-kelas-inventory-supplier-po.png) | Ya setelah re-render | Tidak ada; jalur PO/Receipt memakai gap atas dan tengah | Relasi receipt, item, movement, dan parfum terbaca tanpa connector panjang melintasi node lain | PASS | Re-render + inspeksi class-relations |
| `C05` Batas Layanan dan Sistem Eksternal | [`C05-batas-layanan-eksternal.png`](./visual/C05-batas-layanan-eksternal.png) | Ya setelah re-render | Tidak ada; service/payment/notification memakai koridor luar node | Adapter/provider boundaries terbaca; jalur Prisma tidak melintasi teks persistence; chatbot tetap tanpa edge | PASS | Re-render + inspeksi class-relations |

## Perubahan layout yang terbukti perlu

- Indeks: ukuran teks 44 baris traceability diturunkan dari 8 ke 7 dengan spacing lebih rapat agar tiga baris per entry tidak saling menimpa.
- A05: hasil webhook dipindah ke lane atas; connector error diberi routing points dan label background; connector `signature valid` dan `locked` diroute menghindari node pembayaran/token.
- C01/C02: connector relasi top-row diarahkan dari sisi bawah class dan label ditempatkan pada gap, bukan melintasi isi class.
- C03/C04/C05: connector panjang diroute melalui gap di antara row atau di luar perimeter node; label diberi latar putih agar tidak menimpa teks class.

Perubahan tersebut hanya geometri, routing, dan typography. ID halaman, urutan, label semantik A05/A08, native `mxCell`/`mxGeometry`, dan ukuran A4 landscape dipertahankan.

## Batas evidence

Review ini membuktikan ekspor resmi dan inspeksi gambar diagram. Ini bukan bukti runtime aplikasi, provider Midtrans/RajaOngkir/Cloudinary/email, database, chatbot kanonik, atau UI screenshot. Screenshot aplikasi lama tetap tidak diubah dan tidak diverifikasi ulang pada pass ini.
