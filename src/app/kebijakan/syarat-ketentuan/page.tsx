import PolicyShell from "@/components/layout/PolicyShell";

const LAST_UPDATED = "28 November 2026";

function Section({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <section>
      <h2 className="font-cormorant text-2xl font-light text-heading mb-2">{title}</h2>
      <div className="text-sm text-text-muted leading-relaxed flex flex-col gap-2">{children}</div>
    </section>
  );
}

export default function SyaratKetentuanPage() {
  return (
    <PolicyShell
      title="Syarat & Ketentuan"
      description={`Aturan penggunaan situs Fragrance de la Vie. Terakhir diperbarui ${LAST_UPDATED}.`}
    >
      <Section title="Akun">
        <p>
          Pembelian online memerlukan akun dan login. Pengguna minimal berusia 17 tahun; di bawah itu
          perlu didampingi orang tua atau wali. Password berpanjang 8 sampai 72 karakter.
        </p>
      </Section>

      <Section title="Penggunaan Situs">
        <p>
          Dengan mengakses situs ini, kamu setuju memakai konten dan fiturnya untuk tujuan yang sah:
          mencari informasi, berbelanja, dan berkontribusi review. Penyalahgunaan akun atau konten
          (spam, konten menyesatkan, plagiarisme) bisa berujung penonaktifan.
        </p>
      </Section>

      <Section title="Pemesanan dan Pembayaran">
        <p>
          Stok diperiksa saat pesanan dibuat, bukan saat barang masuk keranjang. Pembayaran dilakukan
          lewat Midtrans dalam 24 jam; pesanan yang tidak dibayar atau gagal dibayar dibatalkan
          otomatis. Jika terjadi kesalahan harga yang jelas, toko berhak membatalkan atau menyesuaikan
          pesanan, dan dana yang sudah dibayar dikembalikan penuh. Toko juga dapat menolak atau
          membatalkan pesanan jika stok bermasalah atau ada indikasi penyalahgunaan atau penipuan.
        </p>
      </Section>

      <Section title="Produk">
        <p>
          Produk dijamin asli (lihat Garansi Keaslian). Persepsi aroma dan performa berbeda tiap
          orang karena dipengaruhi kulit, cuaca, dan cara pemakaian. Notes dan accords adalah
          panduan, bukan jaminan, dan data performa berasal dari vote pengguna. Ketentuan retur ada
          di Kebijakan Retur.
        </p>
      </Section>

      <Section title="Konten Pengguna">
        <p>
          Review dan vote yang kamu berikan ditampilkan secara publik dengan nama tampilanmu. Kami
          berhak menyaring konten yang tidak sesuai dengan pedoman konten kami.
        </p>
      </Section>

      <Section title="Hak Kekayaan Intelektual">
        <p>
          Teks, gambar, artikel, dan logo di situs ini milik Fragrance de la Vie dan tidak boleh
          disalin atau dipakai tanpa izin, kecuali konten yang dibuat pengguna.
        </p>
      </Section>

      <Section title="Hukum dan Perubahan Ketentuan">
        <p>
          Berlaku hukum Republik Indonesia. Sengketa diselesaikan lewat musyawarah terlebih dahulu,
          dan jika tidak tercapai, lewat jalur hukum yang berlaku di Indonesia. Perubahan ketentuan
          ditampilkan di situs beserta tanggal berlakunya; menggunakan layanan setelah tanggal itu
          berarti kamu menyetujui perubahan.
        </p>
      </Section>
    </PolicyShell>
  );
}
