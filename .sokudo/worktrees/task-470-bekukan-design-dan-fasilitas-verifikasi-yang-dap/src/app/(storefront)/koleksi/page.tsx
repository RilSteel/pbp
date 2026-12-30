import { redirect } from "next/navigation";
import { auth } from "@/auth";
import { getUserCollections } from "@/lib/collection-service";
import ParfumCard from "@/components/ui/ParfumCard";
import Link from "next/link";

export default async function KoleksiPage() {
  const session = await auth();
  if (!session?.user) {
    redirect("/login?callbackUrl=/koleksi");
  }

  const collections = await getUserCollections(session.user.id);

  return (
    <>
      <main className="pt-28 pb-20 px-4 md:px-8 lg:px-12 max-w-7xl mx-auto">
        <h1 className="font-cormorant text-3xl font-light text-heading mb-2">
          Koleksi Kamu
        </h1>
        <p className="text-sm text-text-muted mb-8">
          {collections.length > 0
            ? `${collections.length} parfum tersimpan.`
            : "Belum ada parfum yang kamu simpan. Jelajahi dan tambah ke koleksi!"}
        </p>

        {collections.length > 0 ? (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-6">
            {collections.map((c) => {
              const parfum = c.parfum;
              return (
                <ParfumCard
                  key={c.id}
                  name={parfum.name}
                  brand={parfum.brand.name}
                  accord={parfum.accords.map((a) => a.tag.name).join(" · ")}
                  rating={parfum.rating}
                  longevity={parfum.longevityLabel}
                  emoji={parfum.emoji}
                  bgGradient={parfum.bgGradient}
                  slug={parfum.slug}
                  imageUrl={parfum.imageUrl}
                />
              );
            })}
          </div>
        ) : (
          <div className="text-center py-20">
            <p className="text-text-muted text-sm">
              <Link href="/parfum" className="text-primary hover:underline">
                Jelajahi parfum sekarang
              </Link>
            </p>
          </div>
        )}
      </main>
    </>
  );
}
