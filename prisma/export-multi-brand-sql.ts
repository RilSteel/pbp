import "dotenv/config";
import { PrismaClient } from "@prisma/client";
import { PrismaPg } from "@prisma/adapter-pg";
import fs from "node:fs";
import path from "node:path";

const url = process.env.DATABASE_URL ?? "";
if (url.includes("db.prisma.io")) {
  console.error("🛑 DATABASE_URL mengarah ke production. Export ini harus dari database lokal.");
  process.exit(1);
}

const prisma = new PrismaClient({
  adapter: new PrismaPg({ connectionString: url }),
});

function lit(v: string | null | undefined): string {
  if (v === null || v === undefined) return "NULL";
  return `'${v.replaceAll("'", "''")}'`;
}

function slugify(text: string): string {
  return text
    .toLowerCase()
    .replaceAll(/[^a-z0-9\s-]/g, "")
    .trim()
    .replaceAll(/\s+/g, "-");
}

async function main() {
  const jsonPath = path.join(__dirname, "..", "import-multi-brand.json");
  const items: { name: string }[] = JSON.parse(fs.readFileSync(jsonPath, "utf-8"));
  const slugs = items.map((i) => slugify(i.name));

  const parfums = await prisma.parfum.findMany({
    where: { slug: { in: slugs } },
    include: {
      brand: true,
      notes: { include: { note: true } },
      accords: { include: { tag: true } },
    },
    orderBy: { name: "asc" },
  });

  const missing = slugs.filter((s) => !parfums.some((p) => p.slug === s));
  if (missing.length > 0) {
    console.error("🛑 Parfum berikut tidak ada di database lokal:");
    missing.forEach((s) => console.error(`   - ${s}`));
    process.exit(1);
  }

  const brands = new Map<string, string>();
  const tags = new Set<string>();
  for (const p of parfums) {
    brands.set(p.brand.name, slugify(p.brand.name));
    p.accords.forEach((a) => tags.add(a.tag.name));
  }

  const out: string[] = [];
  out.push("-- Generated dari database lokal. Jalankan lewat: npx prisma db execute --file");
  out.push("DO $$");
  out.push("DECLARE v_pid text;");
  out.push("BEGIN");

  for (const [name, slug] of brands) {
    out.push(`  INSERT INTO brands (id, name, slug) VALUES (gen_random_uuid()::text, ${lit(name)}, ${lit(slug)}) ON CONFLICT DO NOTHING;`);
  }
  for (const name of tags) {
    out.push(`  INSERT INTO accord_tags (id, name) VALUES (gen_random_uuid()::text, ${lit(name)}) ON CONFLICT DO NOTHING;`);
  }

  for (const p of parfums) {
    out.push(`  IF NOT EXISTS (SELECT 1 FROM parfums WHERE slug = ${lit(p.slug)}) THEN`);
    out.push("    v_pid := gen_random_uuid()::text;");
    out.push(`    INSERT INTO parfums (id, name, slug, "brandId", emoji, "bgGradient", "longevityLabel", concentration, sillage, projection, gender, description, stock, "updatedAt")`);
    out.push(`    VALUES (v_pid, ${lit(p.name)}, ${lit(p.slug)}, (SELECT id FROM brands WHERE name = ${lit(p.brand.name)}), ${lit(p.emoji)}, ${lit(p.bgGradient)}, ${lit(p.longevityLabel)}, ${lit(p.concentration)}, ${lit(p.sillage)}, ${lit(p.projection)}, ${lit(p.gender)}::"Gender", ${lit(p.description)}, ${p.stock}, now());`);
    for (const n of p.notes) {
      out.push(`    INSERT INTO parfum_notes (id, "parfumId", "noteId", position) VALUES (gen_random_uuid()::text, v_pid, (SELECT id FROM notes WHERE label = ${lit(n.note.label)}), ${lit(n.position)}::"NotePosition");`);
    }
    for (const a of p.accords) {
      out.push(`    INSERT INTO parfum_accords ("parfumId", "tagId", "order") VALUES (v_pid, (SELECT id FROM accord_tags WHERE name = ${lit(a.tag.name)}), ${a.order});`);
    }
    out.push("  END IF;");
  }

  out.push("END $$;");

  const outPath = path.join(__dirname, "multi-brand-import.sql");
  fs.writeFileSync(outPath, out.join("\n") + "\n");
  console.log(`✅ ${parfums.length} parfum ditulis ke ${outPath}`);
}

main()
  .catch((e) => {
    console.error("❌ Export gagal:", e);
    process.exitCode = 1;
  })
  .finally(async () => {
    await prisma.$disconnect();
  });