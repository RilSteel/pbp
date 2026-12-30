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

export default function PrivasiPage() {
  return (
    <PolicyShell
      title="Kebijakan Privasi"
      description={`Bagaimana Fragrance de la Vie mengelola data pribadimu. Terakhir diperbarui ${LAST_UPDATED}.`}
    >
      <Section title="Data yang Kami Kumpulkan">
        <ul className="list-disc pl-5">
          <li>Data akun: nama, email, foto profil, dan password.</li>
          <li>Alamat pengiriman yang kamu simpan.</li>
          <li>Data pesanan: item, alamat, kurir, total, dan riwayat status.</li>
          <li>Review dan vote yang kamu buat.</li>
          <li>Pesan lewat form Kontak: nama, email, nomor pesanan, dan isi pesan.</li>
          <li>Tautan situs yang kamu isi sendiri di profil, serta cookie untuk sesi login dan preferensi tampilan.</li>
        </ul>
      </Section>

      <Section title="Penggunaan Data">
        <p>
          Data dipakai untuk membuat akun, memproses pesanan dan pembayaran, mengirim barang, mengirim
          email terkait akun dan pesanan, membalas pertanyaanmu, serta menampilkan review dan vote
          dengan nama tampilanmu. Data tidak dipakai untuk tujuan lain tanpa persetujuanmu.
        </p>
      </Section>

      <Section title="Pihak Ketiga">
        <p>Fungsi tertentu memakai layanan pihak ketiga:</p>
        <ul className="list-disc pl-5">
          <li>Midtrans untuk pembayaran.</li>
          <li>RajaOngkir untuk tarif pengiriman.</li>
          <li>Google, jika kamu mendaftar atau masuk dengan akun Google.</li>
          <li>Layanan email untuk email konfirmasi dan reset password.</li>
        </ul>
        <p>
          Data yang dikirim dibatasi sebatas yang diperlukan untuk fungsi masing-masing. Fragrance de
          la Vie tidak menjual data pribadimu.
        </p>
      </Section>

      <Section title="Keamanan">
        <p>
          Akses fitur dibatasi sesuai peran akun, dan sistem membatasi percobaan login atau
          permintaan yang berlebihan.
        </p>
      </Section>

      <Section title="Hakmu atas Data">
        <p>
          Kamu bisa memperbarui nama dan foto profil serta mengelola alamat pengiriman dari halaman
          profil. Untuk meminta penghapusan akun atau data, kirim permintaan lewat halaman Kontak
          (kategori hal lainnya) dengan menyebut email akunmu. Kami memverifikasi identitas sebelum
          memproses. Data transaksi seperti pesanan dan invoice tetap disimpan karena kewajiban
          pencatatan transaksi.
        </p>
      </Section>

      <Section title="Lama Penyimpanan">
        <p>
          Data akun disimpan selama akun aktif. Data pesanan dan invoice disimpan sesuai kewajiban
          pencatatan transaksi. Pesan Kontak disimpan selama diperlukan untuk menangani pertanyaanmu.
        </p>
      </Section>

      <Section title="Perubahan Kebijakan dan Kontak">
        <p>
          Perubahan kebijakan diumumkan di situs beserta tanggal berlakunya. Pertanyaan soal data
          pribadi bisa dikirim lewat WhatsApp 0895701227254, email fragrancedelavie@gmail.com, atau
          halaman Kontak.
        </p>
      </Section>
    </PolicyShell>
  );
}
