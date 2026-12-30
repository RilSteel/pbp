# Panduan Setup Project (Fragrance de la Vie / FV)

Dokumen ini buat kalian berdua yang pegang bagian chatbot/Python. Tujuannya
cuma satu: biar project Next.js-nya bisa jalan di laptop kalian, **tanpa
perlu ngerti dulu gimana kodenya disusun di dalam**. Kalau nanti udah jalan
dan mau mulai ngoprek bagian Next.js (misal tugas kecil yang dibagi), baru
nanya ke yang pegang bagian itu soal strukturnya.

Ikutin dari atas ke bawah, jangan loncat-loncat.

---

## 0. Yang perlu diinstall dulu

- **Node.js** versi 20 atau lebih baru — cek https://nodejs.org (pilih versi
  LTS)
- **Docker Desktop** — https://www.docker.com/products/docker-desktop/
  (dipakai buat jalanin database, bukan buat jalanin aplikasinya)
- **Git** — biasanya udah ada di Mac/Linux, kalau di Windows install dari
  https://git-scm.com
- (Opsional tapi disaranin) **VS Code** buat buka kodenya

Cek semua udah keinstall dengan benar:

```bash
node -v
docker -v
git -v
```

Ketiganya harus keluar nomor versi, bukan error "command not found".

---

## 1. Minta akses dulu ke pemegang repo

Sebelum mulai, minta ke yang pegang repo (bagian Next.js):
1. **Diundang ke repo GitHub-nya** (kalau belum).
2. **Nilai isi file `.env`** (bukan file-nya, isinya aja) dikirim lewat chat
   **pribadi**, bukan di grup, bukan di-commit ke git. Ini kredensial, jangan
   disebar.

---

## 2. Clone repo-nya

```bash
git clone <URL-REPO-DI-SINI>
cd <nama-folder-repo>
```

---

## 3. Install semua dependency

```bash
npm install
```

Ini bakal lama di percobaan pertama (ngedownload banyak package). Tunggu
aja sampai selesai tanpa error merah.

---

## 4. Siapkan file `.env.local`

Di dalam repo ada file `.env.example` — itu daftar semua variabel yang
dibutuhkan, tapi tanpa isi aslinya (buat alasan keamanan).

1. Duplikat file itu, kasih nama `.env.local`:
   ```bash
   cp .env.example .env.local
   ```
2. Buka `.env.local`, isi tiap baris dengan nilai yang dikasih di Langkah 1.

**Catatan penting:** beberapa variabel (kunci Midtrans, RajaOngkir) itu
**opsional** buat sekadar menjalankan aplikasi. Kalau dikosongin, fitur
pembayaran online cuma bakal nonaktif otomatis dengan pesan yang jelas
("Belum dikonfigurasi") — bukan error yang bikin aplikasinya crash. Jadi
kalau sementara belum dikasih kunci itu, nggak masalah, lanjut aja dulu.

**Jangan pernah** commit file `.env.local` ke git. Harusnya udah otomatis
diabaikan (ada di `.gitignore`), tapi kalau suatu saat `git status` nunjukin
file ini mau ke-commit, STOP dan tanya dulu.

---

## 5. Jalankan database (lewat Docker)

Project ini butuh 2 database Postgres yang jalan di container Docker:
satu buat development (`fhreiz-dev-db`), satu buat automated testing
(`fhreiz-test-db`). Keduanya didefinisikan di file compose yang udah ada
di repo.

```bash
docker compose -f docker-compose.dev.yml up -d
docker compose -f docker-compose.test.yml up -d
```

Cek keduanya jalan dan sehat:

```bash
docker ps
```

Harus ada 2 baris, `fhreiz-dev-db` dan `fhreiz-test-db`, status-nya
`Up ... (healthy)`.

### Kalau muncul error "port already in use" atau "address already in use"

Ini artinya ada sesuatu di laptop kalian yang udah pakai port `5432`
duluan (biasanya Postgres yang terinstall langsung di sistem, bukan lewat
Docker). Caranya:

**Di Linux (Debian/Ubuntu):**
```bash
sudo lsof -nP -iTCP:5432 -sTCP:LISTEN
```
Kalau yang nongol proses `postgres`, cek nama service-nya:
```bash
systemctl status postgresql*
```
Matiin dan cegah dia nyala otomatis lagi pas reboot:
```bash
sudo systemctl stop postgresql@<versi>-main
sudo systemctl mask postgresql@<versi>-main
```
(Ganti `<versi>` sesuai yang muncul di `systemctl status` tadi, misal `18`.)

**Di Mac:** biasanya karena Postgres.app atau `brew services` lagi jalan.
Matiin lewat Postgres.app, atau `brew services stop postgresql`.

**Di Windows:** cek di "Services" apakah ada service bernama
`postgresql-x64-...` yang `Running`, stop dari situ.

Setelah portnya bebas, ulangi lagi command `docker compose up -d` di atas.

### Kalau container jalan tapi aplikasi tetap nggak bisa connect

Kadang container-nya kebuat duluan sebelum portnya bener-bener bebas, jadi
dia "nyala" tapi nggak benar-benar nge-listen di port-nya. Coba:
```bash
docker compose -f docker-compose.dev.yml down
docker compose -f docker-compose.dev.yml up -d --force-recreate
```
Data di database **nggak hilang** walau container-nya dibikin ulang,
karena datanya disimpan terpisah di Docker volume.

---

## 6. Migrasi database + isi data awal

Setelah database-nya jalan, buat struktur tabelnya dan isi data contoh:

```bash
npx prisma migrate deploy
npx prisma db seed
```

Kalau ini sukses tanpa error, database kalian udah siap pakai.

---

## 7. Jalankan aplikasinya

```bash
npm run dev
```

Tunggu sampai muncul tulisan `Ready`, lalu buka browser ke:

```
http://localhost:3000
```

Harusnya kelihatan halaman toko parfumnya.

---

## 8. Login

Tanya ke pemegang repo apakah ada akun admin test yang bisa dipakai
bareng-bareng. Kalau belum ada, kalian bisa daftar akun baru sendiri lewat
halaman "Daftar", lalu minta pemegang repo nge-upgrade role akun kalian
jadi admin (langsung lewat database, bukan sesuatu yang bisa kalian
lakukan sendiri).

---

## 9. Troubleshooting umum

| Gejala | Kemungkinan penyebab | Coba ini |
|---|---|---|
| `ECONNREFUSED` pas buka halaman apa pun | Database Docker belum jalan/belum sehat | `docker ps`, pastikan kedua container `Up (healthy)` |
| Halaman kebuka tapi datanya kosong semua | Sama kayak di atas — error-nya ketelan diam-diam | Cek terminal tempat `npm run dev` jalan, cari tulisan merah `PrismaClientKnownRequestError` |
| `npm install` error soal versi Node | Node-nya kelewat lama | Update ke versi LTS terbaru |
| `.env.local` nggak ketemu / app minta env tertentu | Lupa Langkah 4, atau ada variabel baru yang belum diisi | Bandingkan lagi dengan `.env.example`, isi yang kurang |
| Opsi pembayaran Midtrans abu-abu/disabled | Memang disengaja kalau kunci Midtrans belum diisi | Bukan bug, aman diabaikan buat sekadar menjalankan aplikasi |

Kalau errornya nggak ada di tabel ini: **jangan coba-coba utak-atik sendiri
terlalu lama**. Screenshot/copy error-nya lengkap (jangan cuma judulnya),
kirim ke grup atau ke pemegang repo langsung.

---

## 10. Kalau nanti mau mulai lihat-lihat kodenya

Ini bukan panduan arsitektur lengkap, cuma peta super ringkas biar nggak
kesasar nyari file:

- `src/app/` — halaman-halaman yang kelihatan di browser
- `src/app/api/` — endpoint backend (yang bakal dipanggil dari Python nanti)
- `src/lib/` — logika bisnis (perhitungan, validasi, dll)
- `src/components/` — potongan UI yang dipakai berulang
- `prisma/schema.prisma` — definisi struktur database
- `tests/` — automated test

---

## 11. Cara kerja tim di git (biar nggak bentrok)

- **Jangan push langsung ke `main`.** Bikin branch sendiri per tugas, baru
  nanti digabung lewat Pull Request yang direview dulu.
- **Jangan pernah commit `.env*`** atau file apa pun yang isinya kredensial.
- **Migrasi database** (perubahan struktur tabel) dikoordinasiin dulu lewat
  grup sebelum dibuat, biar nggak bentrok sama perubahan orang lain.

---

Kalau semua langkah di atas udah jalan sampai Langkah 7 dan halamannya
kebuka normal, berarti setup kalian udah beres. Selamat ngoprek.
