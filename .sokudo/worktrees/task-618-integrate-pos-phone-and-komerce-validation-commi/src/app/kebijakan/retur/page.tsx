import PolicyShell from "@/components/layout/PolicyShell";

export default function ReturPage() {
  return (
    <PolicyShell
      title="Kebijakan Retur"
      description="Draft kebijakan retur Fragrance de la Vie — belum final, menunggu review."
    >
      <section>
        <h2 className="font-cormorant text-2xl font-light text-heading mb-2">
          Produk Rusak / Salah Kirim
        </h2>
<p className="text-sm text-text-muted leading-relaxed">
          Kalau pesananmu datang dengan bentuk rusak fisik, atau salah item,
          hubungi kami via WhatsApp maksimal 3 hari setelah paket diterima, dengan
          menyertakan foto pesanan yang rusak/salah. Kami akan bantu proses
          penggantian sesuai ketersediaan stok.
        </p>
      </section>

      <section>
        <h2 className="font-cormorant text-2xl font-light text-heading mb-2">
          Keterbatasan Retur Aroma
        </h2>
        <p className="text-sm text-text-muted leading-relaxed">
          Karena parfum adalah produk kosmetik yang erat dengan preferensi
          personal dan higienitas, kami tidak dapat menerima retur berbasis
          selera/hidung (mis. aroma kurang cocok setelah dibuka). Kami sangat
          menyarankan membaca ulasan dan detail produk sebelum memutuskan.
        </p>
      </section>

      <section>
        <h2 className="font-cormorant text-2xl font-light text-heading mb-2">
          Proses Retur
        </h2>
        <p className="text-sm text-text-muted leading-relaxed">
          Retur diproses manual oleh admin via WhatsApp. Detail persyaratan
          kemasan, biaya pengiriman balik, dan rentang waktu penyelesaian
          bakal diisi lengkap di sini setelah dikonfirmasi kebijakan
          operasional toko.
        </p>
      </section>
    </PolicyShell>
  );
}