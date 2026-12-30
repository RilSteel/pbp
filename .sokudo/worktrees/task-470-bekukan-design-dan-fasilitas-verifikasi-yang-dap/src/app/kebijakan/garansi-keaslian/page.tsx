import PolicyShell from "@/components/layout/PolicyShell";

export default function GaransiKeaslianPage() {
  return (
    <PolicyShell
      title="Garansi Keaslian"
      description="Komitmen kami terhadap produk asli — draft, menunggu review."
    >
      <section>
        <h2 className="font-cormorant text-2xl font-light text-heading mb-2">
          Jaminan Produk Asli
        </h2>
        <p className="text-sm text-text-muted leading-relaxed">
          Semua produk yang dijual di Fragrance de la Vie dijamin 100% asli,
          diperoleh dari distributor resmi. Kami menolak barang KW/tester
          palsu dan tidak pernah mencampur stok asli dengan barang abal-abal.
        </p>
      </section>

      <section>
        <h2 className="font-cormorant text-2xl font-light text-heading mb-2">
          Cara Cek Keaslian
        </h2>
        <p className="text-sm text-text-muted leading-relaxed">
          Kami mendorong kamu memverifikasi sendiri: cek batch code di bagian
          bawah box, kualitas cetak box, dan segel produk. Panduan lengkapnya
          ada di artikel edukasi kami.
        </p>
      </section>

      <section>
        <h2 className="font-cormorant text-2xl font-light text-heading mb-2">
          Klaim Garansi
        </h2>
        <p className="text-sm text-text-muted leading-relaxed">
          Kalau terbukti produk tidak asli, kami ganti penuh. Detail mekanisme
          klaim (batas waktu, bukti yang dibutuhkan) bakal dilengkapi setelah
          kebijakan dikonfirmasi tim.
        </p>
      </section>
    </PolicyShell>
  );
}