
import { config } from "dotenv";
import { PrismaClient, Prisma, Gender, NotePosition } from "@prisma/client";
import { PrismaPg } from "@prisma/adapter-pg";
import fs from "node:fs";
import path from "node:path";

const NOTE_DEFAULTS = {
  emoji: "🧴",
  category: "-",
  description: "-",
  color: "bg-slate-50 border-slate-100",
  accent: "#9AA4B4",
};
type NoteMetadata = Partial<typeof NOTE_DEFAULTS>;
type DefaultLog = { field: string; value: unknown };
type ImportItem = {
  name: string;
  brand: string;
  gender: Gender;
  notes: { label: string; position: NotePosition }[];
  legacyNotes: boolean;
  accords: string[];
  noteMetadata: Map<string, NoteMetadata>;
  year?: number;
  volume?: number;
  description?: string;
  imageUrl?: string;
  concentration?: string;
  sillage?: string;
  longevityLabel?: string;
};

function slugify(text: string): string {
  return text.toLowerCase().replaceAll(/[^a-z0-9\s-]/g, "").trim().replaceAll(/\s+/g, "-");
}

function object(value: unknown, field: string): Record<string, unknown> {
  if (!value || typeof value !== "object" || Array.isArray(value)) {
    throw new Error(`${field}: harus object`);
  }
  return value as Record<string, unknown>;
}

function onlyKeys(value: Record<string, unknown>, keys: string[], field: string) {
  for (const key of Object.keys(value)) {
    if (!keys.includes(key)) throw new Error(`${field}.${key}: field tidak didukung`);
  }
}

function text(value: unknown, field: string): string {
  if (typeof value !== "string" || !value.trim()) throw new Error(`${field}: harus string nonkosong`);
  return value.trim();
}

function labels(value: unknown, field: string): string[] {
  if (!Array.isArray(value)) throw new Error(`${field}: harus string[]`);
  return value.map((label, index) => text(label, `${field}[${index}]`));
}

function optionalInteger(value: unknown, field: string): number | undefined {
  if (value === undefined) return undefined;
  if (typeof value !== "number" || !Number.isInteger(value) || value < 1 || value > 2147483647) {
    throw new Error(`${field}: harus integer positif dalam rentang PostgreSQL Int`);
  }
  return value;
}

function parseItem(value: unknown): ImportItem {
  const raw = object(value, "entri");
  onlyKeys(raw, ["name", "brand", "gender", "notes", "accords", "year", "volume", "size",
    "description", "imageUrl", "concentration", "sillage", "longevityLabel", "noteMetadata"], "entri");
  const name = text(raw.name, "name");
  const brand = text(raw.brand, "brand");
  if (!slugify(name) || !slugify(brand)) throw new Error("name/brand: slug ASCII tidak boleh kosong");
  if (raw.gender !== Gender.UNISEX && raw.gender !== Gender.PRIA && raw.gender !== Gender.WANITA) {
    throw new Error("gender: harus UNISEX, PRIA atau WANITA");
  }
  const notes: ImportItem["notes"] = [];
  const legacyNotes = Array.isArray(raw.notes);
  if (legacyNotes) {
    notes.push(...labels(raw.notes, "notes").map(label => ({ label, position: NotePosition.MIDDLE })));
  } else {
    const pyramid = object(raw.notes, "notes");
    onlyKeys(pyramid, ["top", "middle", "base"], "notes");
    for (const [key, position] of [["top", NotePosition.TOP], ["middle", NotePosition.MIDDLE],
      ["base", NotePosition.BASE]] as const) {
      notes.push(...labels(pyramid[key], `notes.${key}`).map(label => ({ label, position })));
    }
  }
  for (const note of notes) {
    if (!slugify(note.label)) throw new Error(`notes: slug ASCII kosong untuk ${JSON.stringify(note.label)}`);
  }
  const noteMetadata = new Map<string, NoteMetadata>();
  if (raw.noteMetadata !== undefined) {
    for (const [label, value] of Object.entries(object(raw.noteMetadata, "noteMetadata"))) {
      const key = text(label, "noteMetadata.label").toLowerCase();
      if (noteMetadata.has(key)) throw new Error(`noteMetadata: key ambigu ${JSON.stringify(label)}`);
      if (!notes.some(note => note.label.toLowerCase() === key)) {
        throw new Error(`noteMetadata: ${JSON.stringify(label)} tidak dirujuk notes`);
      }
      const metadata = object(value, `noteMetadata.${label}`);
      onlyKeys(metadata, Object.keys(NOTE_DEFAULTS), `noteMetadata.${label}`);
      const parsed: NoteMetadata = {};
      for (const field of Object.keys(NOTE_DEFAULTS) as (keyof NoteMetadata)[]) {
        if (metadata[field] !== undefined) parsed[field] = text(metadata[field], `noteMetadata.${label}.${field}`);
      }
      noteMetadata.set(key, parsed);
    }
  }
  const volume = optionalInteger(raw.volume, "volume");
  const size = optionalInteger(raw.size, "size");
  if (volume !== undefined && size !== undefined && volume !== size) throw new Error("volume/size: nilainya berbeda");
  if (raw.description !== undefined && typeof raw.description !== "string") throw new Error("description: harus string");
  let imageUrl: string | undefined;
  if (raw.imageUrl !== undefined) {
    imageUrl = text(raw.imageUrl, "imageUrl");
    const url = new URL(imageUrl);
    if (!["http:", "https:"].includes(url.protocol)) throw new Error("imageUrl: harus URL http(s)");
  }
  return {
    name, brand, gender: raw.gender, notes, legacyNotes, noteMetadata,
    accords: [...new Set(labels(raw.accords, "accords"))],
    year: optionalInteger(raw.year, "year"), volume: volume ?? size,
    description: raw.description as string | undefined, imageUrl,
    concentration: raw.concentration === undefined ? undefined : text(raw.concentration, "concentration"),
    sillage: raw.sillage === undefined ? undefined : text(raw.sillage, "sillage"),
    longevityLabel: raw.longevityLabel === undefined ? undefined : text(raw.longevityLabel, "longevityLabel"),
  };
}

async function importItem(tx: Prisma.TransactionClient, item: ImportItem) {
  let slug = slugify(item.name);
  let existing = await tx.parfum.findUnique({ where: { slug }, include: { brand: true } });
  if (existing && existing.brand.name !== item.brand) {
    slug = slugify(`${item.brand} ${item.name}`);
    existing = await tx.parfum.findUnique({ where: { slug }, include: { brand: true } });
  }
  if (existing) {
    if (existing.brand.name === item.brand) return { skipped: true as const, slug };
    throw new Error(`Slug alternatif ${JSON.stringify(slug)} milik brand ${JSON.stringify(existing.brand.name)}`);
  }

  const defaults: DefaultLog[] = [
    { field: "emoji", value: "🧴" },
    { field: "bgGradient", value: "linear-gradient(135deg, #E8D5C0, #D4B896)" },
    { field: "stock", value: 10 }, { field: "projection", value: "Sedang" },
    { field: "weightGram", value: 1000 }, { field: "large", value: false },
    { field: "rating (DB)", value: 0 }, { field: "price", value: null }, { field: "dupeInfo", value: null },
  ];
  for (const [field, fallback] of [["concentration", "-"], ["sillage", "-"],
    ["longevityLabel", "-"], ["description", ""], ["year", null], ["volume", null], ["imageUrl", null]] as const) {
    if (item[field] === undefined) defaults.push({ field, value: fallback });
  }
  const oldBrand = await tx.brand.findUnique({ where: { name: item.brand } });
  const brand = await tx.brand.upsert({
    where: { name: item.brand }, update: {}, create: { name: item.brand, slug: slugify(item.brand) },
  });
  const newNotes: string[] = [];
  const notes: { noteId: string; position: NotePosition }[] = [];
  const joined = new Set<string>();
  for (const { label, position } of item.notes) {
    const matches = await tx.note.findMany({ where: { label: { equals: label, mode: "insensitive" } } });
    if (matches.length > 1) throw new Error(`Note ${JSON.stringify(label)} ambigu: ${matches.map(n => n.label).join(", ")}`);
    let note = matches[0];
    if (!note) {
      const metadata = item.noteMetadata.get(label.toLowerCase()) ?? {};
      const collision = await tx.note.findUnique({ where: { slug: slugify(label) } });
      if (collision) throw new Error(`Slug Note ${JSON.stringify(slugify(label))} milik label ${JSON.stringify(collision.label)}`);
      note = await tx.note.create({ data: { label, slug: slugify(label), ...NOTE_DEFAULTS, ...metadata } });
      newNotes.push(note.label);
      for (const field of Object.keys(NOTE_DEFAULTS) as (keyof NoteMetadata)[]) {
        if (metadata[field] === undefined) defaults.push({ field: `Note[${label}].${field}`, value: NOTE_DEFAULTS[field] });
      }
      defaults.push({ field: `Note[${label}].imageUrl`, value: null });
    }
    const key = `${note.id}:${position}`;
    if (!joined.has(key)) {
      joined.add(key);
      notes.push({ noteId: note.id, position });
    }
  }
  let newAccords = 0;
  const accords: { tagId: string; order: number }[] = [];
  for (const [order, name] of item.accords.entries()) {
    const oldTag = await tx.accordTag.findUnique({ where: { name } });
    const tag = await tx.accordTag.upsert({ where: { name }, update: {}, create: { name } });
    if (!oldTag) newAccords++;
    accords.push({ tagId: tag.id, order });
  }
  const parfum = await tx.parfum.create({ data: {
    name: item.name, slug, brandId: brand.id, gender: item.gender,
    emoji: "🧴", bgGradient: "linear-gradient(135deg, #E8D5C0, #D4B896)", stock: 10,
    concentration: item.concentration ?? "-", sillage: item.sillage ?? "-",
    longevityLabel: item.longevityLabel ?? "-", description: item.description ?? "",
    year: item.year, volume: item.volume, imageUrl: item.imageUrl,
    notes: { create: notes }, accords: { create: accords },
  } });
  await tx.stockMovement.create({ data: {
    parfumId: parfum.id, parfumName: parfum.name, delta: 10, stockAfter: 10,
    type: "OPENING_BALANCE", reason: "Stok awal",
  } });
  return { skipped: false as const, slug, newBrands: oldBrand ? 0 : 1, newNotes, newAccords, defaults };
}

async function main() {
  if (process.argv.length !== 4) throw new Error("Pemakaian: npx tsx prisma/import-generic.ts <file.json> <app-origin>");
  const raw: unknown = JSON.parse(fs.readFileSync(path.resolve(process.argv[2]), "utf-8"));
  if (!Array.isArray(raw)) throw new Error("Root JSON harus array");
  const items: ImportItem[] = [];
  const invalid: string[] = [];
  raw.forEach((value, index) => {
    try { items.push(parseItem(value)); }
    catch (error) { invalid.push(`Entri ${index + 1}: ${error instanceof Error ? error.message : String(error)}`); }
  });
  if (invalid.length) throw new Error(`Validasi gagal; tidak ada writes:\n${invalid.join("\n")}`);
  config({ path: process.env.DOTENV_CONFIG_PATH ?? ".env", quiet: true });
  if (!process.env.DATABASE_URL) throw new Error("DATABASE_URL wajib tersedia");
  const app = new URL(process.argv[3]);
  if (!["http:", "https:"].includes(app.protocol) || app.username || app.password ||
    app.pathname !== "/" || app.search || app.hash) {
    throw new Error("app-origin harus origin http(s) tanpa path, kredensial, query atau hash");
  }
  if (app.protocol === "http:" && !["localhost", "127.0.0.1", "[::1]"].includes(app.hostname)) {
    throw new Error("app-origin nonlokal harus HTTPS agar cookie sesi terlindungi");
  }
  const cookie = process.env.IMPORT_ADMIN_COOKIE;
  if (!cookie?.trim() || /[\r\n]/.test(cookie)) throw new Error("IMPORT_ADMIN_COOKIE wajib berisi Cookie sesi admin valid");
  const prisma = new PrismaClient({ adapter: new PrismaPg({ connectionString: process.env.DATABASE_URL }) });
  const created: string[] = [], skipped: string[] = [], failed: string[] = [], newNotes: string[] = [];
  let newBrands = 0, newAccords = 0;
  try {
    console.log(`Mulai import ${items.length} parfum dari JSON lokal`);
    for (const item of items) {
      if (item.legacyNotes) console.warn(`Warning ${item.brand} / ${item.name}: notes string[] legacy dipetakan ke MIDDLE`);
      try {
        const result = await prisma.$transaction(tx => importItem(tx, item), {
          isolationLevel: Prisma.TransactionIsolationLevel.Serializable,
        });
        const label = `${item.brand} / ${item.name} (${result.slug})`;
        if (result.skipped) { skipped.push(label); console.log(`Skipped: ${label}`); continue; }
        created.push(label);
        newBrands += result.newBrands;
        newAccords += result.newAccords;
        newNotes.push(...result.newNotes);
        console.log(`Dibuat: ${label}`);
        for (const entry of result.defaults) console.log(`Default ${item.brand} / ${item.name}: ${entry.field}=${JSON.stringify(entry.value)}`);
      } catch (error) {
        const message = `${item.brand} / ${item.name}: ${error instanceof Error ? error.message : String(error)}`;
        failed.push(message);
        console.error(`Gagal: ${message}`);
      }
    }
    console.log(`Ringkasan: brand dibuat=${newBrands}, notes dibuat=${newNotes.length}, accords dibuat=${newAccords}, parfum dibuat=${created.length}, skipped=${skipped.length}, failed=${failed.length}`);
    console.log(`Daftar Note baru (${newNotes.length}): ${JSON.stringify(newNotes)}`);
    if (failed.length) process.exitCode = 1;
    if (created.length || skipped.length) {
      try {
        const response = await fetch(new URL("/api/admin/catalog/revalidate", app), {
          method: "POST",
          headers: { "Content-Type": "application/json", Cookie: cookie, Origin: app.origin },
          body: "{}", redirect: "error", signal: AbortSignal.timeout(10_000),
        });
        if (!response.ok) throw new Error(`HTTP ${response.status}`);
        const result: unknown = await response.json();
        if (!result || typeof result !== "object" || !("revalidated" in result) || result.revalidated !== true) {
          throw new Error("Respons invalidasi tidak valid");
        }
        console.log("Invalidasi katalog berhasil");
      } catch (error) {
        const reason = error instanceof Error && /^HTTP \d{3}$/.test(error.message) ? ` (${error.message})` : "";
        console.error(`Invalidasi katalog gagal${reason}; ${created.length} parfum sudah commit, ${skipped.length} skipped. Perbaiki sesi/koneksi dan ulangi perintah; data committed tidak dibatalkan.`);
        process.exitCode = 1;
      }
    }
  } finally { await prisma.$disconnect(); }
}

if (require.main === module) {
  main().catch(error => {
    console.error(error instanceof Error ? error.message : String(error));
    process.exitCode = 1;
  });
}
