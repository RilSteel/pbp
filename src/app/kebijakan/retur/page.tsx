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

export default function ReturPage() {
  return (
    <PolicyShell
      title="Kebijakan Retur"
      description={`Ketentuan retur dan klaim kerusakan Fragrance de la Vie. Terakhir diperbarui ${LAST_UPDATED}.`}
    >
      <Section title="Kapan Pesanan Bisa Diretur">
        <p>Retur bisa diajukan kalau paket yang kamu terima dalam kondisi tidak layak, yaitu:</p>
        <ul className="list-disc pl-5">
          <li>botol pecah atau bocor,</li>
          <li>isi juice kurang dari volume yang tertera,</li>
          <li>kualitas juice buruk,</li>
          <li>produk salah kirim atau tidak sesuai pesanan.</li>
        </ul>
      </Section>

      <Section title="Batas Waktu">
        <p>
          Pengajuan dibuka maksimal 3 hari sejak pesanan diterima, termasuk kalau kamu sudah menekan
          konfirmasi pesanan diterima. Pengajuan setelah batas ini tidak diproses. Kalau paket
          bermasalah, sebaiknya laporkan dulu sebelum konfirmasi.
        </p>
      </Section>

      <Section title="Syarat Produk">
        <p>
          Produk dikembalikan dengan kemasan asli dan kelengkapannya (box dan pelindung), serta tidak
          dipakai berlebihan. Untuk klaim botol pecah atau isi kurang, simpan botol dan sisa isinya
          sebagai bukti. Untuk klaim kualitas juice, pemakaian sebatas untuk mengenali masalah masih
          kami terima.
        </p>
      </Section>

      <Section title="Yang Tidak Bisa Diretur">
        <p>Karena parfum erat dengan selera personal dan higienitas, retur tidak diterima untuk:</p>
        <ul className="list-disc pl-5">
          <li>berubah pikiran atau aroma kurang cocok dengan seleramu,</li>
          <li>produk yang sudah dipakai berlebihan,</li>
          <li>kerusakan akibat kelalaian setelah paket diterima,</li>
          <li>klaim tanpa bukti,</li>
          <li>pengajuan di luar batas 3 hari.</li>
        </ul>
        <p>Kami sarankan baca ulasan dan detail produk dulu sebelum membeli.</p>
      </Section>

      <Section title="Cara Mengajukan Retur">
        <ol className="list-decimal pl-5">
          <li>Buka halaman Kontak dan pilih kategori retur.</li>
          <li>Isi nomor pesanan (lihat di halaman Pesanan Saya) dan jelaskan masalahnya.</li>
          <li>
            Siapkan foto botol dan kemasan, serta video unboxing yang direkam sejak paket masih
            tertutup. Kirim lewat WhatsApp atau email toko dengan mencantumkan nomor pesanan.
          </li>
          <li>Tunggu balasan kami, maksimal 1×24 jam kerja.</li>
        </ol>
        <p>Retur diproses manual oleh admin.</p>
      </Section>

      <Section title="Penyelesaian">
        <p>
          Kalau retur disetujui, produk diganti dengan yang sama. Kalau penggantian tidak
          memungkinkan, dana dikembalikan lewat transfer ke rekening atau e-wallet kamu, diproses 3
          sampai 7 hari kerja setelah retur disetujui. Kalau stok pengganti habis, kamu bisa memilih
          menunggu stok tersedia atau menerima pengembalian dana. Ongkos kirim retur yang disetujui
          ditanggung toko.
        </p>
      </Section>

      <Section title="Pembelian di Toko">
        <p>
          Barang yang dibeli langsung di toko bisa diretur dengan ketentuan yang sama (kondisi tidak
          layak, maksimal 3 hari sejak pembelian) dengan membawa struk. Produk diperiksa langsung di
          toko.
        </p>
      </Section>
    </PolicyShell>
  );
}
