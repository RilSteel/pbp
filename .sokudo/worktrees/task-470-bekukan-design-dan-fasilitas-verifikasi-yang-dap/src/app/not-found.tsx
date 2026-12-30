import Link from "next/link";
import Button from "@/components/ui/Button";

export default function NotFound() {
  return (
    <div className="min-h-screen bg-background flex flex-col items-center justify-center px-8 text-center">
      <div className="text-6xl mb-6">🌿</div>
      <h1 className="font-cormorant text-6xl font-light text-heading mb-4">
        404
      </h1>
      <p className="font-cormorant text-2xl italic text-primary mb-4">
        Aroma ini tidak ditemukan
      </p>
      <p className="text-sm text-text-muted max-w-sm leading-relaxed mb-10">
        Halaman yang kamu cari mungkin sudah dipindahkan atau tidak tersedia.
        Kembali ke beranda dan jelajahi koleksi parfum kami.
      </p>
      <Button variant="primary" asChild className="px-8 py-3.5 text-sm font-medium rounded-full no-underline hover:bg-primary">
        <Link href="/">Kembali ke Beranda</Link>
      </Button>
    </div>
  );
}
