import PolicyShell from "@/components/layout/PolicyShell";

export default function SyaratKetentuanPage() {
  return (
    <PolicyShell
      title="Syarat & Ketentuan"
      description="Aturan penggunaan situs Fragrance de la Vie — draft, menunggu review."
    >
      <section>
        <h2 className="font-cormorant text-2xl font-light text-heading mb-2">
          Penggunaan Situs
        </h2>
        <p className="text-sm text-text-muted leading-relaxed">
          Dengan mengakses situs ini, kamu setuju memakai konten dan fiturnya
          untuk tujuan yang sah: mencari informasi, berbelanja, dan
          berkontribusi review. Penyalahgunaan akun atau konten (spam, konten
          menyesatkan, plagiarisme) bisa berujung penonaktifan.
        </p>
      </section>

      <section>
        <h2 className="font-cormorant text-2xl font-light text-heading mb-2">
          Transaksi
        </h2>
        <p className="text-sm text-text-muted leading-relaxed">
          Harga tertera dapat berubah sewaktu-waktu tanpa pemberitahuan
          sebelumnya. Pesanan dianggap sah setelah dikonfirmasi admin.
          Pembayaran dilakukan manual via transfer, dikonfirmasi melalui
          WhatsApp.
        </p>
      </section>

      <section>
        <h2 className="font-cormorant text-2xl font-light text-heading mb-2">
          Konten Pengguna
        </h2>
        <p className="text-sm text-text-muted leading-relaxed">
          Review dan vote yang kamu berikan jadi milik publik situs ini untuk
          ditampilkan. Kami berhak menyaring konten yang tidak sesuai dengan
          pedoman konten kami.
        </p>
      </section>
    </PolicyShell>
  );
}