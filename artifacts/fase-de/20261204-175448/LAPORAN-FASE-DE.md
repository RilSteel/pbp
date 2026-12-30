# Laporan Pengujian Fase D dan E

Dibuat otomatis: 4/12/2026, 17.54.56

## 1. Ringkasan

| Tahap | Status | Total test | Lulus | Gagal |
| --- | --- | --- | --- | --- |
| Unit (white box dan unit) | LULUS | 1592 | 1592 | 0 |
| Integrasi | dilewati | - | - | - |
| E2E (Playwright) | dilewati | - | - | - |

## 2. Pengujian White Box

Proses Kirim Pesan Kontak (`submitContact`):

| No | Nama test | Hasil |
| --- | --- | --- |
| 1 | submitContact - white box basis paths P1 (baseline): semua isian valid, pengiriman sukses | PASS |
| 2 | submitContact - white box basis paths P2 (D1 true): honeypot terisi -> pesan sukses palsu, email tidak dikirim | PASS |
| 3 | submitContact - white box basis paths P3 (D2 true): nama kurang dari 2 karakter -> error name | PASS |
| 4 | submitContact - white box basis paths P4 (D3 true): nama lebih dari 80 karakter -> error name | PASS |
| 5 | submitContact - white box basis paths P5 (D4 true): format email tidak valid -> error email | PASS |
| 6 | submitContact - white box basis paths P6 (D5 true): email valid tetapi lebih dari 120 karakter -> error email | PASS |
| 7 | submitContact - white box basis paths P7 (D6 true): kategori di luar daftar -> error category | PASS |
| 8 | submitContact - white box basis paths P8 (D7 true): pesan kurang dari 10 karakter -> error message | PASS |
| 9 | submitContact - white box basis paths P9 (D8 true): pesan lebih dari 1000 karakter -> error message | PASS |
| 10 | submitContact - white box basis paths P10 (D9 true): persetujuan tidak dicentang -> error consent | PASS |
| 11 | submitContact - white box basis paths P11 (exception): sendContactEmails melempar error -> pesan belum terkirim | PASS |
| 12 | submitContact - nilai batas (boundary) nama tepat 2 karakter diterima | PASS |
| 13 | submitContact - nilai batas (boundary) nama tepat 80 karakter diterima | PASS |
| 14 | submitContact - nilai batas (boundary) pesan tepat 10 karakter diterima | PASS |
| 15 | submitContact - nilai batas (boundary) pesan tepat 1000 karakter diterima | PASS |
| 16 | submitContact - nilai batas (boundary) nomor pesanan terisi diteruskan ke sendContactEmails | PASS |
| 17 | submitContact - nilai batas (boundary) spasi di awal/akhir nama dan email dipangkas | PASS |
| 18 | submitContact - fallback field kosong form tanpa field sama sekali: fallback ?? "" ditangani, honeypot lolos | PASS |

## 3. Cakupan Kode

| Jenis | Cakupan total |
| --- | --- |
| Statement | 66.97% |
| Branch | 61.1% |
| Function | 65.02% |
| Line | 69.3% |

Berkas yang tersentuh test:

| Berkas | Statement | Branch | Function | Line |
| --- | --- | --- | --- | --- |
| scripts/set-owner.ts | 34.69% | 50% | 62.5% | 33.33% |
| src/app/(storefront)/checkout/page.tsx | 41.14% | 38.25% | 47.05% | 43.33% |
| src/app/(storefront)/kontak/actions.ts | 100% | 100% | 100% | 100% |
| src/app/(storefront)/orders/[id]/invoice/invoice.module.css | 100% | 100% | 100% | 100% |
| src/app/(storefront)/orders/[id]/invoice/page.tsx | 100% | 85.71% | 100% | 100% |
| src/app/(storefront)/orders/[id]/page.tsx | 30.16% | 37.58% | 31.57% | 33.75% |
| src/app/(storefront)/orders/page.tsx | 12.76% | 10.52% | 6.25% | 13.63% |
| src/app/(storefront)/page.tsx | 100% | 100% | 100% | 100% |
| src/app/(storefront)/parfum/[slug]/page.tsx | 61.11% | 58.33% | 66.66% | 66.66% |
| src/app/(storefront)/profile/addresses/page.tsx | 100% | 100% | 100% | 100% |
| src/app/(storefront)/profile/details/page.tsx | 100% | 100% | 100% | 100% |
| src/app/(storefront)/profile/invoices/page.tsx | 100% | 100% | 100% | 100% |
| src/app/(storefront)/profile/layout.tsx | 50% | 100% | 0% | 50% |
| src/app/(storefront)/profile/orders/page.tsx | 100% | 100% | 100% | 100% |
| src/app/(storefront)/profile/page.tsx | 100% | 100% | 100% | 100% |
| src/app/(storefront)/profile/security/page.tsx | 100% | 100% | 100% | 100% |
| src/app/admin/kasir/transaksi/page.tsx | 95% | 50% | 100% | 100% |
| src/app/admin/laporan/katalog/catalog-report-service.ts | 100% | 100% | 100% | 100% |
| src/app/admin/laporan/katalog/catalog-report.module.css | 100% | 100% | 100% | 100% |
| src/app/admin/laporan/katalog/error.tsx | 100% | 100% | 100% | 100% |
| src/app/admin/laporan/katalog/loading.tsx | 100% | 100% | 100% | 100% |
| src/app/admin/laporan/katalog/page.tsx | 84.61% | 82.14% | 100% | 90% |
| src/app/admin/laporan/katalog/PrintCatalogButton.tsx | 100% | 100% | 100% | 100% |
| src/app/admin/laporan/koleksi/collection-report-service.ts | 100% | 78.57% | 100% | 100% |
| src/app/admin/laporan/koleksi/error.tsx | 100% | 100% | 100% | 100% |
| src/app/admin/laporan/koleksi/loading.tsx | 100% | 100% | 100% | 100% |
| src/app/admin/laporan/koleksi/page.tsx | 100% | 100% | 100% | 100% |
| src/app/admin/laporan/page.tsx | 85.71% | 75% | 100% | 85.71% |
| src/app/admin/laporan/penjualan/report-page-utils.ts | 100% | 50% | 100% | 100% |
| src/app/admin/laporan/penjualan/ReportTable.tsx | 90.9% | 16.66% | 80% | 90.47% |
| src/app/admin/orders/page.tsx | 71.42% | 60% | 20% | 71.42% |
| src/app/admin/users/layout.tsx | 83.33% | 75% | 100% | 83.33% |
| src/app/api/admin/accords/[id]/route.ts | 83.33% | 75% | 100% | 84.84% |
| src/app/api/admin/brands/[id]/route.ts | 83.78% | 75% | 100% | 85.29% |
| src/app/api/admin/kasir/transaksi/route.ts | 96% | 92% | 100% | 100% |
| src/app/api/admin/laporan/penjualan/csv/route.ts | 95.23% | 90% | 100% | 100% |
| src/app/api/admin/notes/[id]/route.ts | 71.15% | 77.77% | 50% | 67.44% |
| src/app/api/admin/orders/[id]/route.ts | 73.91% | 66.66% | 50% | 80.95% |
| src/app/api/admin/reviews/[id]/route.ts | 100% | 100% | 100% | 100% |
| src/app/api/admin/users/[id]/route.ts | 86.84% | 77.77% | 100% | 90.62% |
| src/app/api/admin/users/route.ts | 87.17% | 72.72% | 100% | 93.93% |
| src/app/api/cart/[itemId]/route.ts | 52% | 50% | 50% | 50% |
| src/app/api/orders/route.ts | 45.87% | 34.11% | 25% | 47.05% |
| src/app/api/payment/config/route.ts | 83.33% | 75% | 100% | 83.33% |
| src/app/api/payment/midtrans/checkout/route.ts | 80.39% | 70.83% | 66.66% | 86.66% |
| src/app/api/payment/midtrans/route.ts | 75.75% | 72.72% | 50% | 82.75% |
| src/app/api/profile/addresses/[id]/default/route.ts | 100% | 91.66% | 100% | 100% |
| src/app/api/profile/addresses/[id]/route.ts | 100% | 90% | 100% | 100% |
| src/app/api/profile/addresses/route.ts | 100% | 85.71% | 100% | 100% |
| src/app/api/profile/password/route.ts | 100% | 100% | 100% | 100% |
| src/app/api/profile/route.ts | 100% | 100% | 100% | 100% |
| src/app/api/reviews/[id]/route.ts | 46.34% | 38.7% | 50% | 47.36% |
| src/app/api/sign-cloudinary-params/route.ts | 94.73% | 92.68% | 100% | 97.14% |
| src/app/api/webhook/midtrans/route.ts | 90.69% | 84.21% | 50% | 90.47% |
| src/app/reset-password/[token]/page.tsx | 86.66% | 54.16% | 50% | 89.65% |
| src/auth.config.ts | 100% | 100% | 100% | 100% |
| src/components/admin/AdminNav.tsx | 51.85% | 55% | 35.71% | 57.14% |
| src/components/admin/AdminUserRoleTable.tsx | 77.5% | 46.66% | 70% | 86.11% |
| src/components/admin/DeleteButton.tsx | 80% | 50% | 83.33% | 80% |
| src/components/admin/kasir/PrintReceiptButton.tsx | 100% | 100% | 100% | 100% |
| src/components/admin/kasir/TransactionHistoryTable.tsx | 9.3% | 9.8% | 7.14% | 10.25% |
| src/components/admin/NoteForm.tsx | 35% | 36.36% | 23.52% | 37.83% |
| src/components/admin/ParfumForm.tsx | 58.82% | 45.45% | 36% | 60.41% |
| src/components/admin/ParfumNotesAccordsManager.tsx | 75.47% | 65% | 73.91% | 79.77% |
| src/components/admin/ReviewDeleteButton.tsx | 35.71% | 60% | 11.11% | 37.03% |
| src/components/admin/RoleChangeDialog.tsx | 23.68% | 15.38% | 28.57% | 25% |
| src/components/home/ArtikelSection.tsx | 100% | 100% | 100% | 100% |
| src/components/home/hero-clips.ts | 100% | 100% | 100% | 100% |
| src/components/home/HeroSection.tsx | 100% | 100% | 100% | 100% |
| src/components/home/HeroVideo.tsx | 92.55% | 90.19% | 83.87% | 96% |
| src/components/home/NotesCarousel.tsx | 27.69% | 32.25% | 21.42% | 30.5% |
| src/components/home/NotesExplorer.tsx | 100% | 100% | 100% | 100% |
| src/components/layout/BottomNav.tsx | 75% | 68.29% | 42.85% | 75% |
| src/components/layout/Footer.tsx | 100% | 100% | 100% | 100% |
| src/components/layout/LogoutButton.tsx | 21.05% | 3.84% | 11.11% | 22.85% |
| src/components/layout/Navbar.tsx | 47.36% | 47.05% | 35.71% | 50% |
| src/components/layout/SearchSuggest.tsx | 92.5% | 83.72% | 85% | 96.33% |
| src/components/orders/PrintInvoiceButton.tsx | 100% | 100% | 100% | 100% |
| src/components/parfum/detail/CollectionButton.tsx | 65.11% | 43.47% | 25% | 70% |
| src/components/parfum/detail/ParfumGallery.tsx | 93.05% | 87.5% | 100% | 95.23% |
| src/components/parfum/detail/PerformanceVoter.tsx | 100% | 90.32% | 100% | 100% |
| src/components/parfum/detail/ReviewComposer.tsx | 75% | 63.41% | 41.66% | 79.59% |
| src/components/parfum/detail/ReviewSection.tsx | 65.09% | 50.94% | 56.66% | 69.14% |
| src/components/parfum/MobileBuyBar.tsx | 91.66% | 83.33% | 100% | 100% |
| src/components/parfum/ParfumBrowser.tsx | 65% | 54.48% | 79.16% | 74.35% |
| src/components/parfum/ParfumFilter.tsx | 92.59% | 80.76% | 87.5% | 92.3% |
| src/components/parfum/ParfumFilterPanel.tsx | 92.15% | 70.83% | 100% | 95.45% |
| src/components/profile/AccountPageShell.tsx | 100% | 75% | 100% | 100% |
| src/components/profile/AccountSettingsNav.tsx | 100% | 50% | 100% | 100% |
| src/components/profile/AddressBook.tsx | 21.11% | 32.97% | 31.25% | 22.16% |
| src/components/profile/AddressForm.tsx | 63.01% | 55% | 67.5% | 66.66% |
| src/components/profile/ChangePasswordForm.tsx | 100% | 91.66% | 100% | 100% |
| src/components/profile/InvoiceHistory.tsx | 100% | 100% | 100% | 100% |
| src/components/profile/ProfileForm.tsx | 63.82% | 65.11% | 36.36% | 70% |
| src/components/profile/ProfileOrders.tsx | 100% | 100% | 100% | 100% |
| src/components/profile/ProfileSettings.tsx | 100% | 75% | 100% | 100% |
| src/components/ui/ArtikelCard.tsx | 100% | 76.19% | 100% | 100% |
| src/components/ui/Button.tsx | 100% | 100% | 100% | 100% |
| src/components/ui/ConfirmDialog.tsx | 21.87% | 15% | 20% | 20.68% |
| src/components/ui/Logo.tsx | 66.66% | 50% | 66.66% | 66.66% |
| src/components/ui/NoteChip.tsx | 100% | 66.66% | 100% | 100% |
| src/components/ui/ParfumCard.tsx | 100% | 85% | 100% | 100% |
| src/components/ui/Reveal.tsx | 33.33% | 37.5% | 25% | 38.46% |
| src/context/CartContext.tsx | 38.26% | 55.67% | 50% | 39.79% |
| src/lib/accord-accent.ts | 100% | 100% | 100% | 100% |
| src/lib/auth-callbacks.ts | 86.74% | 79.74% | 57.14% | 88.15% |
| src/lib/auth-error.ts | 100% | 100% | 100% | 100% |
| src/lib/auth-providers.ts | 100% | 100% | 100% | 100% |
| src/lib/cache.ts | 66.66% | 0% | 0% | 66.66% |
| src/lib/cart-service.ts | 8.45% | 4.65% | 9.09% | 9.37% |
| src/lib/checkout-weight.ts | 100% | 91.3% | 100% | 100% |
| src/lib/cloudinary.ts | 93.33% | 86.66% | 100% | 100% |
| src/lib/csrf.ts | 91.66% | 100% | 100% | 90% |
| src/lib/email.ts | 59.15% | 40% | 66.66% | 58.82% |
| src/lib/env.ts | 77.5% | 75% | 64.7% | 75% |
| src/lib/format.ts | 100% | 100% | 100% | 100% |
| src/lib/get-client-ip.ts | 96.77% | 93.75% | 100% | 100% |
| src/lib/idempotency-errors.ts | 100% | 100% | 100% | 100% |
| src/lib/idempotency-service.ts | 48.1% | 36.61% | 68.42% | 47.94% |
| src/lib/invoice-service.ts | 100% | 100% | 100% | 100% |
| src/lib/logger.ts | 50% | 35.71% | 66.66% | 50% |
| src/lib/midtrans-service.ts | 78.78% | 70% | 83.33% | 77.77% |
| src/lib/midtrans-token-service.ts | 94.11% | 82.92% | 100% | 96.77% |
| src/lib/order-notifications.ts | 57.14% | 14.28% | 100% | 66.66% |
| src/lib/order-service.ts | 65.44% | 69.25% | 65% | 66.87% |
| src/lib/order-status.ts | 100% | 100% | 100% | 100% |
| src/lib/parfum-weight.ts | 95% | 80% | 100% | 95% |
| src/lib/pos-payment-client.ts | 86.95% | 88.57% | 70% | 92.3% |
| src/lib/pos-service.ts | 96.96% | 81.57% | 100% | 96.77% |
| src/lib/prisma.ts | 80% | 75% | 100% | 80% |
| src/lib/profile-image.ts | 94.73% | 94.11% | 100% | 100% |
| src/lib/profile-order-service.ts | 100% | 100% | 100% | 100% |
| src/lib/profile-password-service.ts | 100% | 100% | 100% | 100% |
| src/lib/rate-limit-key.ts | 92.3% | 79.16% | 100% | 92.3% |
| src/lib/rate-limit.ts | 53.89% | 40% | 48.71% | 55.34% |
| src/lib/report-csv.ts | 100% | 100% | 100% | 100% |
| src/lib/report-range.ts | 92.3% | 78.57% | 100% | 98.33% |
| src/lib/revalidate.ts | 100% | 100% | 100% | 100% |
| src/lib/roles.ts | 100% | 100% | 100% | 100% |
| src/lib/sales-report-service.ts | 98% | 85.71% | 91.66% | 97.91% |
| src/lib/security-log.ts | 75% | 50% | 100% | 75% |
| src/lib/session-version.ts | 100% | 100% | 100% | 100% |
| src/lib/shipping-service.ts | 60.37% | 62.16% | 75% | 62% |
| src/lib/stock-service.ts | 14.28% | 10% | 16.66% | 14.28% |
| src/lib/user-role-service.ts | 94.44% | 90.47% | 100% | 96.87% |
| src/lib/utils.ts | 12.5% | 0% | 50% | 20% |
| src/lib/uuid.ts | 100% | 100% | 100% | 100% |
| src/lib/validation.ts | 87.15% | 71.92% | 57.89% | 88.57% |
| src/lib/validations/shipping.ts | 89.74% | 88.46% | 100% | 90.9% |
| src/lib/validations/variants.ts | 100% | 90% | 100% | 100% |
| src/proxy.ts | 100% | 87.5% | 100% | 100% |
| tests/helpers/target-url-policy.ts | 100% | 100% | 100% | 100% |

## 4. Test yang Gagal

Tidak ada.

## 5. Catatan dan Batasan

- Black box fungsional (E.1) tidak otomatis. Hasilnya diisi dari skenario uji manual.
- Integrasi dan E2E hanya berjalan jika RUN_INTEGRATION=1 atau RUN_E2E=1 diset, dan butuh database test atau browser.
- White box hanya mencakup proses yang sudah punya test di folder tests/. Proses lain perlu test tambahan.
