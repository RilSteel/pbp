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

export default function GaransiKeaslianPage() {
  return (
    <PolicyShell
      title="Garansi Keaslian"
      description={`Komitmen Fragrance de la Vie terhadap produk asli. Terakhir diperbarui ${LAST_UPDATED}.`}
    >
      <Section title="Jaminan Produk Asli">
        <p>
          Semua produk yang dijual di Fragrance de la Vie dijamin 100% asli, diperoleh dari
          distributor resmi. Kami tidak menjual barang KW atau tester palsu dan tidak pernah
          mencampur stok asli dengan barang tiruan.
        </p>
      </Section>

      <Section title="Cara Cek Keaslian">
        <p>
          Kami mendorong kamu memverifikasi sendiri: cek batch code di bagian bawah box, kualitas
          cetak box, dan segel produk.
        </p>
      </Section>

      <Section title="Klaim Garansi">
        <p>
          Kalau produk terbukti tidak asli, kami ganti penuh. Ajukan lewat halaman Kontak dengan
          nomor pesanan, foto produk, box, dan batch code. Di luar garansi keaslian ini, tidak ada
          garansi tambahan selain Kebijakan Retur untuk produk dengan kondisi tidak layak.
        </p>
      </Section>
    </PolicyShell>
  );
}
