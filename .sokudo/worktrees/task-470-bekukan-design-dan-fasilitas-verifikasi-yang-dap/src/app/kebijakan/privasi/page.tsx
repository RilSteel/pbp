import PolicyShell from "@/components/layout/PolicyShell";

export default function PrivasiPage() {
  return (
    <PolicyShell
      title="Kebijakan Privasi"
      description="Bagaimana kami mengelola data pribadimu — draft, menunggu review."
    >
      <section>
        <h2 className="font-cormorant text-2xl font-light text-heading mb-2">
          Data yang Kami Kumpulkan
        </h2>
        <p className="text-sm text-text-muted leading-relaxed">
          Kami hanya memproses data yang kamu berikan sendiri: nama profil,
          email (via login Google), alamat pengiriman saat checkout, dan isi
          review/vote. Fragrance de la Vie tidak menjual data pribadi ke pihak
          ketiga.
        </p>
      </section>

      <section>
        <h2 className="font-cormorant text-2xl font-light text-heading mb-2">
          Penggunaan Data
        </h2>
        <p className="text-sm text-text-muted leading-relaxed">
          Data digunakan untuk: memproses pesanan, menampilkan review/vote
          publik dengan nama tampilan, dan menjaga keamanan akun. Cookie
          digunakan untuk sesi login dan preferensi tampilan.
        </p>
      </section>

      <section>
        <h2 className="font-cormorant text-2xl font-light text-heading mb-2">
          Hak Kamu
        </h2>
        <p className="text-sm text-text-muted leading-relaxed">
          Kamu bisa meminta penghapusan akun dan data terkait kapan saja
          dengan menghubungi kami. Detail prosedur dan jangka waktu respons
          bakal dilengkapi setelah kebijakan dikonfirmasi.
        </p>
      </section>
    </PolicyShell>
  );
}