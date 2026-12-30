# Browsing & Searching for Fragrances

> Under Review / Menunggu review owner, 11 October 2026 (TASK-191).
> Restored from the approved EN/ID review copy dated 8 October 2026.
> Dipulihkan dari salinan review EN/ID yang disetujui pada 8 Oktober 2026.
> Historical source audit / Audit sumber historis: Git `2f50d95730bb491a310789f00a0bdc0dc714e358`.
> Relevant source delta checked / Delta sumber terkait diperiksa: Git `239cf540b9190d5c68a7f840bebfeb20c776fe51`.
> Target: academic release with external integrations limited to sandbox; deployment configuration is unverified.
> Target: rilis akademik dengan integrasi eksternal dalam batas sandbox; konfigurasi deployment belum diperiksa.
> UNCHECKED / BELUM DICEK: runtime, browser, new HTTP requests, DB, Python parsing, retrieval, and active index version.
> BELUM DICEK: runtime, browser, request HTTP baru, DB, parsing Python, retrieval, dan versi indeks aktif.
> This task has not indexed this copy. Tugas ini belum mengindeks salinan ini.

## English Version

### Home Page & Navigation

#### What's on the Home Page?

The home page contains a hero section, fragrance listings, articles, and a notes explorer. The products and articles shown depend on the available catalog data.

#### Main Navigation Menu

- Click the logo to return to the home page.
- **Parfum** opens the fragrance catalog at `/parfum`.
- **Directory Brand**, in the desktop **Parfum** dropdown, opens `/brand`.
- **Notes** opens `/notes`; **Artikel** opens `/artikel`.
- **Koleksi** appears in the navigation when you are logged in.

The control names above follow the website's Indonesian labels.

### Browsing the Catalog

#### Catalog View

1. Open **Parfum**.
2. Browse the product cards. Each card shows an image or emoji fallback, accord, product name, brand, rating or **Baru**, and a longevity label.
3. Open a card to see product details, price when displayed, stock, and the cart action. Catalog cards do not display prices or an add-to-cart button.

#### Loading More Products

The catalog loads up to eight products in each batch. Use **Muat Lebih Banyak** to append the next batch when more results are available. A saved URL can restore several previously loaded batches. Screen size changes the grid layout, not the batch size.

#### Product List Sorting

- **Paling Populer**: most reviews first.
- **Rating Tertinggi**: highest rating first.
- **Terbaru**: sorted by release year, rather than the date a product was added.
- **A–Z**: product name in alphabetical order.

Price sorting is unavailable. Popularity does not indicate sales or page views.

### Searching for Fragrances

#### Quick Search

1. Type a product name, brand, or note into **Cari parfum...**.
2. Suggestions start after at least two characters and contain up to six products.
3. Click a suggestion, or press Enter with a suggestion selected, to open that product.
4. Submit without a selected suggestion, or use **Lihat semua hasil**, to open the search results page.

The search page displays up to 20 products, ordered by rating. The total match count may be larger than the displayed results.

#### Catalog Filters

Use the controls on `/parfum`:

- **Brand**: choose one brand from the dropdown, or **Semua Brand**.
- **Accord**: choose one of Floral, Woody, Citrus, Fruity, Oriental, Aquatic, Gourmand, Spicy, or Aromatic; choose **Semua** to remove that filter.
- **Gender**: choose **Pria**, **Wanita**, **Unisex**, or **Semua**.
- **Price**: choose a preset range from the dropdown, or **Semua Harga**. The website does not provide a price slider or free min/max inputs.

A price filter excludes products whose price is unavailable. This does not mean those products cost zero.

#### Search by Notes

You can type a note label into the search field. Matches may come from the product name, brand name, or note label. A result is therefore not proof that the product contains that note: check the product's notes. The six-suggestion and 20-result limits still apply; this search does not list every matching fragrance.

#### Combining Filters

You can combine one brand, one accord, one gender, and one price preset. For example, select **Floral**, **Wanita**, and a price range offered in the dropdown.

Text or note search is separate from those catalog filters. Do not treat a note search plus filtering a few returned candidates by budget as a complete catalog search.

### Viewing Product Details

#### Open a Product

Open a product card to view its name, brand, description, rating, stock, and other available details. A valid product image can be opened in a larger view; a product without an image uses a fallback.

Price and bottle volume are displayed conditionally. If no price is displayed, do not assume the product is free; check the current API response when available. Read the current stock on the detail page; catalog information does not reserve stock or guarantee checkout availability.

Adding a product to the cart requires login. The cart button is disabled when stock is exhausted. These are website actions; the chatbot cannot add products to the cart.

#### Scent Profile

The notes pyramid groups the product's notes into **Top**, **Middle/Heart**, and **Base** layers. Some layers may be empty. This guide makes no product-specific timing or wear-duration guarantees.

#### Accord / Scent Family

Read the accord labels shown for the selected product. Use those labels to help browse similar fragrances; do not assume every product has the same labels.

#### Key Details

- Concentration, accord, and gender are shown in the detail section.
- Bottle volume and price depend on the available data and display conditions.
- Longevity, sillage, and projection in the metadata section are marked **Klaim Brand** (brand claims).
- Community performance votes are shown separately. Brand claims are not measurements established by this guide.

#### Customer Reviews

The review section displays a rating summary and review count. Individual reviews show the reviewer, rating, text, date, helpful votes, and a verified-purchase badge when that review is marked as verified. The badge is conditional; do not describe every review as a verified purchase.

#### Performance Votes

Community votes cover **longevity**, **sillage**, and **projection**. The page shows aggregate results and a vote count. No votes means no community result; an unavailable aggregate is not a score of zero. Do not promise a full distribution of votes for each choice.

#### Related Products

**Parfum Serupa** shows up to three products selected by shared accord tags from a limited candidate set. It is not a list based on a visitor's browsing history, same-brand membership, or best-selling status. There may be fewer results when matching data is unavailable.

### Brand Pages & Articles

#### Brand Pages

Open **Directory Brand** from the desktop **Parfum** menu, or visit `/brand`. Choose a brand to see its name, product count, and product cards. Use the main catalog if you want the catalog's filtering controls.

#### Articles

Open **Artikel** at `/artikel` to browse the entries available on the website. This guide does not guarantee any particular title or topic. Website navigation does not grant the chatbot permission to call additional article endpoints.

### Common Issues & Tips

#### Can't Find a Specific Fragrance

Check spelling, try the brand name or a note label, and remove restrictive catalog filters. You can also browse the brand directory. An absent search result does not prove the product is out of stock; check stock in product details when available.

#### Product Image Is Missing

An emoji fallback may mean that no usable image is supplied. A failed image load can also have network or hosting causes. Try refreshing the page or another connection; these steps do not guarantee a fix.

#### Filters or Loading More Products Fail

If a catalog error offers **Coba lagi**, use it to retry. You can also refresh the page. Do not infer a specific JavaScript or network problem from the message alone.

#### Compare Products Manually

Open two product detail pages in separate browser tabs and compare the notes, rating, and available price or volume. This is a manual browsing tip, not a built-in comparison feature.

#### Browse Within a Budget

Use a price preset, then inspect the available prices in product details. **Paling Populer** means more reviews; **Rating Tertinggi** means a higher rating. **Terbaru** does not imply a discount or launch promotion.

### Chatbot Data and Access Limits

The chatbot reads catalog data only through the GET endpoints allowed by `docs/api-chatbot-contract.md`: `/api/parfum`, `/api/parfum/{slug}`, `/api/search/suggest`, and `/api/artikel`. It cannot access the database directly or perform cart, checkout, payment, or admin actions.

The list API defaults to eight items per page, accepts up to 24 per page, and caps the page parameter at 100. These API limits do not change the website's eight-product batches. Text search is a separate route and cannot be combined with catalog filters in a single audited request. Article-detail API permission remains unresolved.

Product facts, prices, and stock must come from actual API responses, not examples or stored guesses in this guide. Search suggestions contain up to six products without prices, stock, or notes. Fetch product detail by slug for those fields, then link to `/parfum/{slug}` for the user to continue on the website.

List prices can be `null`; detail prices and volumes can be absent. Report unavailable information honestly. If fetching data fails, say it could not be retrieved; do not turn an API failure into “no products found” or “out of stock.”

## Versi Indonesia

### Halaman Beranda & Navigasi

#### Apa yang Ada di Beranda?

Beranda memuat bagian hero, daftar parfum, artikel, dan penjelajahan notes. Produk dan artikel yang tampil mengikuti data katalog yang tersedia.

#### Menu Navigasi Utama

- Klik logo untuk kembali ke beranda.
- **Parfum** membuka katalog di `/parfum`.
- **Directory Brand**, di dropdown **Parfum** pada desktop, membuka `/brand`.
- **Notes** membuka `/notes`; **Artikel** membuka `/artikel`.
- **Koleksi** muncul di navigasi setelah Anda login.

Nama kontrol di atas mengikuti label bahasa Indonesia pada website.

### Menjelajahi Katalog

#### Tampilan Katalog

1. Buka **Parfum**.
2. Jelajahi kartu produk. Setiap kartu menampilkan gambar atau emoji pengganti, accord, nama produk, brand, rating atau **Baru**, dan label longevity.
3. Buka kartu untuk melihat detail, harga jika ditampilkan, stok, dan tombol keranjang. Kartu katalog tidak menampilkan harga atau tombol tambah ke keranjang.

#### Memuat Lebih Banyak Produk

Katalog memuat maksimal delapan produk per batch. Gunakan **Muat Lebih Banyak** untuk menambahkan batch berikutnya ketika masih ada hasil. URL yang disimpan dapat membuka kembali beberapa batch yang sebelumnya dimuat. Ukuran layar mengubah susunan grid, bukan ukuran batch.

#### Sortir Daftar Produk

- **Paling Populer**: jumlah review terbanyak terlebih dahulu.
- **Rating Tertinggi**: rating tertinggi terlebih dahulu.
- **Terbaru**: berdasarkan tahun rilis, bukan tanggal produk ditambahkan.
- **A–Z**: nama produk menurut abjad.

Sortir harga belum tersedia. Popularitas tidak menunjukkan jumlah penjualan atau kunjungan halaman.

### Mencari Parfum

#### Pencarian Cepat

1. Ketik nama produk, brand, atau note di **Cari parfum...**.
2. Saran mulai muncul setelah minimal dua karakter dan berisi maksimal enam produk.
3. Klik saran, atau tekan Enter ketika sebuah saran dipilih, untuk membuka produk tersebut.
4. Kirim pencarian tanpa memilih saran, atau gunakan **Lihat semua hasil**, untuk membuka halaman hasil pencarian.

Halaman pencarian menampilkan maksimal 20 produk, diurutkan menurut rating. Jumlah total kecocokan bisa lebih besar daripada hasil yang ditampilkan.

#### Filter Katalog

Gunakan kontrol di `/parfum`:

- **Brand**: pilih satu brand dari dropdown, atau **Semua Brand**.
- **Accord**: pilih salah satu dari Floral, Woody, Citrus, Fruity, Oriental, Aquatic, Gourmand, Spicy, atau Aromatic; pilih **Semua** untuk melepas filter ini.
- **Gender**: pilih **Pria**, **Wanita**, **Unisex**, atau **Semua**.
- **Harga**: pilih rentang preset dari dropdown, atau **Semua Harga**. Website tidak menyediakan slider harga atau input min/max bebas.

Filter harga mengecualikan produk yang belum memiliki harga. Itu tidak berarti produk tersebut berharga nol.

#### Cari Berdasarkan Notes

Anda bisa mengetik label note di kolom pencarian. Kecocokan bisa berasal dari nama produk, nama brand, atau label note. Karena itu, hasil pencarian belum membuktikan produk mengandung note tersebut: periksa notes produknya. Batas enam saran dan 20 hasil tetap berlaku; pencarian ini tidak menampilkan seluruh parfum yang cocok.

#### Menggabungkan Filter

Anda bisa menggabungkan satu brand, satu accord, satu gender, dan satu rentang harga preset. Contohnya, pilih **Floral**, **Wanita**, dan rentang harga yang tersedia di dropdown.

Pencarian teks atau note terpisah dari filter katalog tersebut. Mencari note lalu menyaring beberapa kandidat berdasarkan anggaran tidak setara dengan mencari seluruh katalog.

### Melihat Detail Produk

#### Buka Produk

Buka kartu produk untuk melihat nama, brand, deskripsi, rating, stok, dan detail lain yang tersedia. Gambar produk yang valid dapat dibuka dalam tampilan lebih besar; produk tanpa gambar memakai tampilan pengganti.

Harga dan volume botol ditampilkan secara bersyarat. Jika harga tidak ditampilkan, jangan menganggap produk gratis; periksa respons API terkini jika tersedia. Baca stok terkini pada halaman detail; informasi katalog tidak memesan stok atau menjamin ketersediaan saat checkout.

Menambahkan produk ke keranjang memerlukan login. Tombol keranjang dinonaktifkan ketika stok habis. Ini tindakan di website; chatbot tidak dapat menambahkan produk ke keranjang.

#### Profil Aroma

Piramida notes mengelompokkan notes produk menjadi **Top**, **Middle/Heart**, dan **Base**. Sebagian lapisan dapat kosong. Panduan ini tidak memberikan jaminan waktu perubahan aroma atau ketahanan untuk produk tertentu.

#### Accord / Keluarga Aroma

Baca label accord pada produk yang dipilih. Gunakan label tersebut untuk membantu mencari parfum serupa; jangan menganggap setiap produk memiliki label yang sama.

#### Detail Utama

- Konsentrasi, accord, dan gender ditampilkan pada bagian detail.
- Volume botol dan harga bergantung pada data yang tersedia serta kondisi tampilan.
- Longevity, sillage, dan projection pada metadata diberi label **Klaim Brand**.
- Vote performa komunitas ditampilkan terpisah. Klaim brand bukan hasil pengukuran yang dibuktikan oleh panduan ini.

#### Review Pelanggan

Bagian review menampilkan ringkasan rating dan jumlah review. Review individual menampilkan penulis, rating, teks, tanggal, vote helpful, dan badge pembelian terverifikasi jika review tersebut ditandai terverifikasi. Badge ini bersyarat; jangan menyebut semua review berasal dari pembelian terverifikasi.

#### Vote Performa

Vote komunitas mencakup **longevity**, **sillage**, dan **projection**. Halaman menampilkan hasil agregat serta jumlah vote. Tanpa vote, belum ada hasil komunitas; agregat yang belum tersedia bukan skor nol. Jangan menjanjikan distribusi lengkap vote untuk setiap pilihan.

#### Produk Terkait

**Parfum Serupa** menampilkan maksimal tiga produk yang dipilih berdasarkan accord yang sama dari kandidat terbatas. Daftar ini tidak didasarkan pada riwayat kunjungan pengguna, kesamaan brand, atau penjualan terlaris. Hasilnya bisa lebih sedikit jika data yang cocok tidak tersedia.

### Halaman Brand & Artikel

#### Halaman Brand

Buka **Directory Brand** dari menu **Parfum** pada desktop, atau kunjungi `/brand`. Pilih brand untuk melihat nama, jumlah produk, dan kartu produknya. Gunakan katalog utama jika ingin memakai kontrol filter katalog.

#### Artikel

Buka **Artikel** di `/artikel` untuk menjelajahi entri yang tersedia pada website. Panduan ini tidak menjamin judul atau topik tertentu tersedia. Navigasi website tidak memberi chatbot izin untuk memanggil endpoint artikel tambahan.

### Masalah Umum & Tips

#### Tidak Menemukan Parfum Tertentu

Periksa ejaan, coba nama brand atau label note, dan lepaskan filter katalog yang terlalu membatasi. Anda juga bisa membuka direktori brand. Produk yang tidak muncul pada hasil pencarian belum tentu habis; periksa stok di detail produk jika tersedia.

#### Gambar Produk Tidak Muncul

Emoji pengganti dapat berarti tidak ada gambar yang bisa digunakan. Kegagalan memuat gambar juga dapat berkaitan dengan jaringan atau hosting. Coba segarkan halaman atau gunakan koneksi lain; langkah ini tidak menjamin masalah teratasi.

#### Filter atau Pemuatan Produk Tambahan Gagal

Jika pesan error katalog menyediakan **Coba lagi**, gunakan untuk mengulangi permintaan. Anda juga bisa menyegarkan halaman. Jangan menyimpulkan masalah JavaScript atau jaringan tertentu hanya dari pesan tersebut.

#### Membandingkan Produk Secara Manual

Buka dua halaman detail produk di tab browser terpisah, lalu bandingkan notes, rating, dan harga atau volume yang tersedia. Ini tips menjelajah secara manual, bukan fitur perbandingan bawaan.

#### Mencari Sesuai Anggaran

Gunakan rentang harga preset, lalu periksa harga yang tersedia di detail produk. **Paling Populer** berarti lebih banyak review; **Rating Tertinggi** berarti rating lebih tinggi. **Terbaru** tidak berarti ada diskon atau promo peluncuran.

### Batas Data dan Akses Chatbot

Chatbot membaca data katalog hanya melalui endpoint GET yang diizinkan `docs/api-chatbot-contract.md`: `/api/parfum`, `/api/parfum/{slug}`, `/api/search/suggest`, dan `/api/artikel`. Chatbot tidak dapat mengakses database secara langsung atau menjalankan tindakan keranjang, checkout, pembayaran, maupun admin.

API daftar memakai default delapan item per halaman, menerima maksimal 24 per halaman, dan membatasi parameter halaman sampai 100. Batas API ini tidak mengubah batch delapan produk pada website. Pencarian teks memakai route terpisah dan tidak dapat digabung dengan filter katalog dalam satu request yang diaudit. Izin API detail artikel belum diputuskan.

Fakta produk, harga, dan stok harus berasal dari respons API aktual, bukan contoh atau dugaan yang disimpan dalam panduan ini. Saran pencarian berisi maksimal enam produk tanpa harga, stok, atau notes. Ambil detail produk berdasarkan slug untuk memperoleh field tersebut, lalu berikan tautan `/parfum/{slug}` agar pengguna melanjutkan di website.

Harga pada list bisa `null`; harga dan volume pada detail bisa tidak ada. Sampaikan informasi yang belum tersedia dengan jelas. Jika pengambilan data gagal, sampaikan bahwa data belum berhasil diambil; jangan mengubah kegagalan API menjadi jawaban “produk tidak ditemukan” atau “stok habis”.
