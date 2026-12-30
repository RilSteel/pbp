# Fase C screenshot manifest

Source document: `aeddb64c912119bada092701379a254a1320b0f1b3d66479eba4ccb7db32961b.docx`  
Revision baseline: application at `http://localhost:3000`, checked 30 October 2026.  
The DOCX contains 77 unique media files. Each image has two XML references, a DrawingML image and a VML fallback, so the XML occurrence count is 156.

Decision meanings:

- `KEEP`: retained from the original because the mapped source/component remains consistent, or the media is a document diagram rather than an application screen.
- `REPLACE`: replaced in the revised DOCX with a screenshot captured from the running application.
- `UNCHECKED`: retained in the revised DOCX, but the current state could not be safely or completely verified. No replacement was fabricated.

## Replacement capture evidence

No replacement screenshot is retained. The only proposed captures were mobile 382 x 877 images for `image3.png` and `image4.png`; comparison with the original showed the same heading, fields, and CTA, while the DOCX sections do not document a mobile interface. They were therefore rejected as unnecessary viewport changes, and the original media was restored.

## Buyer order-status verification

The follow-up status rule was applied strictly. A read-only Sokudo flow signed out the retained browser session and attempted to open an existing buyer fixture. The login did not reach `Pesanan Saya` (run `8e1951a7-c72b-4883-b670-839915b3b03b`), so no buyer order record was available for screenshot evidence.

| Buyer state | Screenshot result | Decision | Evidence boundary |
|---|---|---|---|
| `PENDING_PAYMENT` | No safe buyer record opened | UNCHECKED | No order was created or changed; old media retained |
| `PAID` | No safe buyer record opened | UNCHECKED | No existing buyer-accessible demo/test record was evidenced |
| `PROCESSING` | No safe buyer record opened | UNCHECKED | No status was forced or changed |
| `SHIPPED` | No safe buyer record opened | UNCHECKED | No tracking or receive-confirmation mutation was performed |
| `COMPLETED` | No safe buyer record opened | UNCHECKED | No status was forced or changed |

The absence of a replacement is intentional. No Midtrans payment, provider screen, fabricated webhook, or database mutation was used. A future screenshot of a buyer-facing status would prove only the application UI state, not a Midtrans end-to-end transaction.

## Complete media inventory

| # | Embedded media | Document location / use case | Current source mapping | Decision | Evidence and reason |
|---:|---|---|---|---|---|
| 1 | `image1.jpg` | Use Case Sistem Bisnis | Document use-case diagram | KEEP | DOCUMENT ARTIFACT; not an application screenshot |
| 2 | `image2.png` | Registrasi dan Login | Document use-case diagram | KEEP | DOCUMENT ARTIFACT; not an application screenshot |
| 3 | `image3.png` | S3-1-A Registrasi Akun | `src/app/register/page.tsx` | KEEP | VERIFIED FROM SOURCE; original image already matches the current heading, fields, CTA, and registration flow. The mobile capture was not used because this section does not document mobile. |
| 4 | `image4.png` | S3-6-C Reset Password | `src/app/lupa-password/page.tsx` | KEEP | VERIFIED FROM SOURCE; original image already matches the current heading, email field, CTA, and reset-request flow. The mobile capture was not used because this section does not document mobile. |
| 5 | `image5.png` | S3-1-F Login | `src/app/login/page.tsx`, `src/components/auth/LoginForm.tsx` | UNCHECKED | The e2e browser retained an authenticated session and `/login` redirected, so no clean login screenshot was inserted |
| 6 | `image6.png` | S3-1-G Logout | `src/components/layout/Navbar.tsx` | UNCHECKED | Source now signs out directly from `Keluar`; the original confirmation dialog is not the current reachable UI |
| 7 | `image7.png` | S3-6-A Mengubah Password | `src/app/(storefront)/profile/page.tsx`, profile password form | KEEP | INFERRED FROM SOURCE; route and password form remain implemented |
| 8 | `image8.png` | S3-6-B Memperbarui Profil Akun | `src/app/(storefront)/profile/page.tsx`, `src/components/profile/ProfileForm.tsx` | KEEP | INFERRED FROM SOURCE; profile and website fields remain implemented |
| 9 | `image9.png` | Mengelola Hak Akses Akun | Document use-case diagram | KEEP | DOCUMENT ARTIFACT; not an application screenshot |
| 10 | `image10.png` | S1-3-A Melihat Daftar Akun | `/admin/users`, `src/components/admin/AdminUserRoleTable.tsx` | KEEP | INFERRED FROM SOURCE; admin account table remains implemented |
| 11 | `image11.png` | Mengelola Data Katalog Parfum | Document use-case diagram | KEEP | DOCUMENT ARTIFACT; not an application screenshot |
| 12 | `image12.png` | S2-2-A Menambah Data Katalog | `/admin/parfum/new`, `src/components/admin/ParfumForm.tsx` | UNCHECKED | Current form includes newer inventory and variant concerns; no safe admin capture was available |
| 13 | `image13.png` | S2-2-A Menambah Data Katalog, brand | `/admin/brands/new`, `src/components/admin/BrandForm.tsx` | KEEP | INFERRED FROM SOURCE; route and form remain implemented |
| 14 | `image14.png` | S2-2-A Menambah Data Katalog, note | `/admin/notes/new`, `src/components/admin/NoteForm.tsx` | KEEP | INFERRED FROM SOURCE; route and form remain implemented |
| 15 | `image15.png` | S2-2-A Menambah Data Katalog, accord | `/admin/accords/new`, `src/components/admin/AccordForm.tsx` | KEEP | INFERRED FROM SOURCE; route and form remain implemented |
| 16 | `image16.png` | S2-2-B Mengubah Data Katalog | `/admin/parfum/[id]`, `src/components/admin/ParfumForm.tsx` | UNCHECKED | Current edit form may include fields not represented in the old image; no safe admin capture |
| 17 | `image17.png` | S2-2-B Mengubah Data Katalog, notes pyramid | `src/components/admin/ParfumNotesAccordsManager.tsx` | KEEP | INFERRED FROM SOURCE; notes pyramid editor remains implemented |
| 18 | `image18.png` | S2-2-B Mengubah Data Katalog, accords | `src/components/admin/ParfumNotesAccordsManager.tsx` | KEEP | INFERRED FROM SOURCE; accord editor remains implemented |
| 19 | `image19.png` | Hapus Parfum | `src/components/admin/DeleteButton.tsx` with `itemType="parfum"` | KEEP | VERIFIED FROM SOURCE; current copy still describes deletion of reviews, votes, and collection links |
| 20 | `image20.png` | Hapus Brand | `src/components/admin/DeleteButton.tsx` with `itemType="brand"` | UNCHECKED | Original image uses the parfum-specific review/vote/collection copy, while current brand copy is generic |
| 21 | `image21.png` | Hapus Notes | `src/components/admin/DeleteButton.tsx` with `itemType="note"` | UNCHECKED | Original image uses the parfum-specific review/vote/collection copy, while current note copy is generic |
| 22 | `image22.png` | S2-3-B Mengelola Gambar Produk | Cloudinary upload widget in admin parfum form | UNCHECKED | External upload state is not safely reproducible and was not fabricated |
| 23 | `image23.png` | Mengelola Stok dan Pengadaan Parfum | Document use-case diagram | KEEP | DOCUMENT ARTIFACT; not an application screenshot |
| 24 | `image24.png` | S2-2-E Menyesuaikan Stok Parfum | `/admin/parfum/[id]`, stock adjustment form | UNCHECKED | Admin session and data state were not safely available for capture |
| 25 | `image25.png` | S2-2-F Melihat Riwayat Perubahan Stok | `/admin/parfum/[id]`, stock movement history | KEEP | INFERRED FROM SOURCE; stock history remains implemented |
| 26 | `image26.png` | S2-2-G Mengelola Data Pemasok | `/admin/suppliers`, `src/components/admin/SupplierAdmin.tsx` | KEEP | INFERRED FROM SOURCE; supplier list and form remain implemented |
| 27 | `image27.png` | S2-2-H Mengelola Purchase Order | `/admin/purchase-orders`, `src/components/admin/PurchaseOrderList.tsx` | KEEP | INFERRED FROM SOURCE; purchase order list remains implemented |
| 28 | `image28.png` | S2-2-H Mengelola Purchase Order, detail | `/admin/purchase-orders/[id]`, `src/components/admin/PurchaseOrderDetail.tsx` | KEEP | INFERRED FROM SOURCE; detail route remains implemented |
| 29 | `image29.png` | S2-2-H Penerimaan Barang | `src/components/admin/PurchaseOrderDetail.tsx` receive form | KEEP | INFERRED FROM SOURCE; receipt form remains implemented |
| 30 | `image30.png` | Mengelola Konten, artikel dan review | Document use-case diagram | KEEP | DOCUMENT ARTIFACT; not an application screenshot |
| 31 | `image31.png` | S2-3-A Mengelola Artikel, create | `/admin/artikel/new`, `src/components/admin/ArtikelForm.tsx` | KEEP | INFERRED FROM SOURCE; article form remains implemented |
| 32 | `image32.png` | S2-3-A Mengelola Artikel, edit | `/admin/artikel/[id]`, `src/components/admin/ArtikelForm.tsx` | KEEP | INFERRED FROM SOURCE; article edit route remains implemented |
| 33 | `image33.png` | S2-3-A Mengelola Artikel, delete note-like copy | `src/components/admin/DeleteButton.tsx` | UNCHECKED | The original deletion text refers to notes and review/vote/collection side effects, not article deletion |
| 34 | `image34.png` | S2-4-A Melihat Daftar Review | `/admin/reviews`, `src/components/admin/ReviewDeleteButton.tsx` | KEEP | INFERRED FROM SOURCE; review list remains implemented |
| 35 | `image35.png` | S2-4-B Menghapus Review | `src/components/admin/ReviewDeleteButton.tsx` | UNCHECKED | Current copy also states that the perfume rating is recalculated; old image does not show that behavior |
| 36 | `image36.png` | Penelusuran Katalog dan Koleksi | Document use-case diagram | KEEP | DOCUMENT ARTIFACT; not an application screenshot |
| 37 | `image37.png` | S3-2-A Menelusuri Katalog | `/parfum`, `src/app/(storefront)/parfum/page.tsx` | UNCHECKED | Current catalog has the mobile `Filter & Urutkan` control, but the available e2e viewport was mobile and no desktop replacement was inserted |
| 38 | `image38.png` | S3-2-D Melihat Detail Parfum | `/parfum/[slug]`, `src/app/(storefront)/parfum/[slug]/page.tsx` | UNCHECKED | Current detail route is reachable, but a matching desktop capture was not available from the e2e runner |
| 39 | `image39.png` | S3-2-D Detail Parfum, performance | `src/components/parfum/detail/PerformanceVoter.tsx` | KEEP | INFERRED FROM SOURCE; performance controls remain implemented |
| 40 | `image40.png` | S3-2-D Detail Parfum, review area | `src/components/parfum/detail/ReviewSection.tsx` | KEEP | INFERRED FROM SOURCE; review section remains implemented |
| 41 | `image41.png` | S3-2-D Detail Parfum, related product area | `/parfum/[slug]` | KEEP | INFERRED FROM SOURCE; detail page still renders related catalog content |
| 42 | `image42.png` | S3-9-A Mengelola Koleksi Pribadi | `/koleksi`, `src/app/(storefront)/koleksi/page.tsx` | KEEP | INFERRED FROM SOURCE; collection route remains implemented |
| 43 | `image43.png` | Pemesanan dan Pembayaran | Document use-case diagram | KEEP | DOCUMENT ARTIFACT; not an application screenshot |
| 44 | `image44.png` | S3-3-A Mengelola Keranjang Belanja | `/cart`, `src/app/(storefront)/cart/page.tsx` | KEEP | INFERRED FROM SOURCE; cart route remains implemented |
| 45 | `image45.png` | S3-3-E Mengelola Alamat Pengiriman | `src/components/profile/AddressBook.tsx`, `AddressForm.tsx` | KEEP | INFERRED FROM SOURCE; address book and form remain implemented |
| 46 | `image46.png` | S3-3-B Checkout Pesanan | `/checkout`, `src/app/(storefront)/checkout/page.tsx` | UNCHECKED | Checkout needs a safe account/cart state; no business mutation was performed for a screenshot |
| 47 | `image47.png` | S3-3-D Melakukan Pembayaran Online | Midtrans hosted payment screen | UNCHECKED | External provider screen; no real payment was triggered |
| 48 | `image48.png` | S3-3-D Payment result / order confirmation | `/orders/[id]`, order confirmation state | UNCHECKED | No buyer-accessible existing order record was opened; no payment, forced status, or fabricated provider result was used |
| 49 | `image49.png` | Pelacakan Pesanan, Invoice, Review, dan Chatbot | Document use-case diagram | KEEP | DOCUMENT ARTIFACT; not an application screenshot |
| 50 | `image50.png` | S3-4-A Melacak Status Pesanan, profile summary | `/profile`, `src/components/profile/ProfileOrders.tsx` | UNCHECKED | Image contains buyer-specific status counts and a latest order; no buyer record was opened in the read-only check |
| 51 | `image51.png` | S3-4-A Melacak Status Pesanan, order list | `/orders`, `src/app/(storefront)/orders/page.tsx` | UNCHECKED | Image contains buyer-specific order records and statuses; read-only login did not reach `Pesanan Saya` |
| 52 | `image52.png` | S3-4-A Melacak Status Pesanan, detail | `/orders/[id]`, `src/app/(storefront)/orders/[id]/page.tsx` | UNCHECKED | Read-only login did not reach `Pesanan Saya`; no buyer-accessible order fixture was evidenced |
| 53 | `image53.png` | S3-4-E Mengonfirmasi Pesanan Diterima | `src/app/(storefront)/orders/[id]/page.tsx`, `ConfirmDialog` | UNCHECKED | Current title/message/button copy differs from the old image; no safe buyer order state was available and no receive mutation was performed |
| 54 | `image54.png` | S3-4-E Confirmation result | `/orders/[id]` after receive confirmation | UNCHECKED | No safe `SHIPPED` buyer record was available; no confirmation mutation was performed |
| 55 | `image55.png` | S3-5-A Mengunduh Invoice | `/orders/[id]/invoice`, `PrintInvoiceButton` | KEEP | VERIFIED FROM SOURCE; invoice page and print control remain implemented |
| 56 | `image56.png` | S3-8-A Memberi Review dan Vote Performa | `src/components/parfum/detail/PerformanceVoter.tsx` | KEEP | INFERRED FROM SOURCE; performance vote UI remains implemented |
| 57 | `image57.png` | S3-8-C Memberi Helpful Vote / review | `src/components/parfum/detail/ReviewSection.tsx` | KEEP | INFERRED FROM SOURCE; review and helpful vote UI remain implemented |
| 58 | `image58.png` | S3-7-A Menggunakan Chatbot | No current chatbot component found in `src`; current UI only exposes the support/contact surface | UNCHECKED | Old mock chatbot state cannot be replaced without inventing a page or behavior |
| 59 | `image59.png` | Memproses Pesanan Online | Document use-case diagram | KEEP | DOCUMENT ARTIFACT; not an application screenshot |
| 60 | `image60.png` | S2-5-A Melihat Daftar Pesanan Online | `/admin/orders`, admin order list | UNCHECKED | Admin order list/status presentation may differ; no safe admin session capture |
| 61 | `image61.png` | S2-5-A Melihat Daftar Pesanan Online, filtered list | `/admin/orders`, admin order filters | UNCHECKED | Admin session and current order fixture were not safely available |
| 62 | `image62.png` | S2-5-B Memperbarui Status Pesanan | `src/components/admin/OrderStatusSelect.tsx` | UNCHECKED | Status and transition controls require a real admin order state |
| 63 | `image63.png` | S2-5-C Mencatat Nomor Resi | `src/components/admin/OrderStatusSelect.tsx`, SHIPPED transition | UNCHECKED | Tracking transition is a data mutation; no admin order was changed for a screenshot |
| 64 | `image64.png` | S2-5-D Mengirim Notifikasi Status Pesanan | `src/lib/order-notifications.ts` backend side effect | UNCHECKED | Current source sends notification email but does not expose an in-app history screen; old image is not verified |
| 65 | `image65.png` | Transaksi Offline, kasir | Document use-case diagram | KEEP | DOCUMENT ARTIFACT; not an application screenshot |
| 66 | `image66.png` | S2-1-A Melayani Transaksi Kasir | `/admin/kasir`, `src/components/cashier/POSDashboard.tsx` | UNCHECKED | Admin/cashier session and live catalog state were not safely available |
| 67 | `image67.png` | S2-1-E Memproses Pembayaran Online, cart | `/admin/kasir/cart`, `src/components/cashier/CartView.tsx` | UNCHECKED | POS cart state requires account/cart data; no data mutation was performed |
| 68 | `image68.png` | S2-1-E Memproses Pembayaran Online, checkout | `/admin/kasir/checkout`, `src/components/cashier/CheckoutForm.tsx` | UNCHECKED | Current POS checkout behavior needs a live cashier order state; no payment was triggered |
| 69 | `image69.png` | S2-1-E Payment result | `src/components/cashier/OrderConfirmation.tsx` | UNCHECKED | Current confirmation includes payment status and receipt links, but no safe order was created for capture |
| 70 | `image70.png` | S2-1-F Mencetak Invoice/Struk | `/admin/kasir/receipt/[orderId]`, `PrintReceiptButton` | KEEP | VERIFIED FROM SOURCE; current receipt route still renders `Struk Pembayaran`, print action, order status, and totals |
| 71 | `image71.png` | Pelaporan Penjualan dan Katalog | Document use-case diagram | KEEP | DOCUMENT ARTIFACT; not an application screenshot |
| 72 | `image72.png` | S1-1-A Melihat Rekapitulasi Penjualan | `/admin/laporan/penjualan` | UNCHECKED | Report filters and live totals need owner/admin data; no report state was fabricated |
| 73 | `image73.png` | S1-1-A Rekapitulasi Penjualan, detail | `/admin/laporan/penjualan` | UNCHECKED | Current report layout may differ from the old image; no safe owner session capture |
| 74 | `image74.png` | S1-1-E Mengunduh Laporan Penjualan | Browser print dialog | UNCHECKED | Browser chrome is outside the application and cannot be safely fabricated |
| 75 | `image75.png` | S1-1-F Melihat Statistik Koleksi | `/admin/laporan/koleksi` | UNCHECKED | Current report includes variant and legacy-stock wording; no safe owner session capture |
| 76 | `image76.png` | S1-2-A Melihat Katalog Parfum | `/admin/laporan/katalog` | UNCHECKED | Current catalog report and pagination were not safely captured with owner access |
| 77 | `image77.png` | S1-2-C Mengunduh Laporan Katalog | Browser print dialog | UNCHECKED | Browser chrome is outside the application and cannot be safely fabricated |

The revised DOCX replaces no media. All 77 original media files remain unchanged; `UNCHECKED` media remain explicitly unverified rather than being fabricated or silently reclassified.
