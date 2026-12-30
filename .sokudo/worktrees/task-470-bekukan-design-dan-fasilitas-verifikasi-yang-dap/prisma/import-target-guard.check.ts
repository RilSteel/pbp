import {
  assertImportTargetUrl, assertTargetIdentity, readTargetIdentity,
  IDENTITY_SQL, MARKER_VALUE_SQL, MARKER_TABLE, type RawQueryClient, type TargetIdentity,
} from "./import-target-guard";

let failures = 0;
const urlCases: [string | undefined, string][] = [
  [undefined, "variabel kosong"],
  ["postgresql://u:p@127.0.0.1:5433/fragrance_dev?schema=public", "dev 5433 (.env lama)"],
  ["postgresql://u:p@127.0.0.1:5432/fragrance_test", "port 5432"],
  ["postgresql://u:p@127.0.0.1:5433/fragrance_test", "port 5433 dengan nama test"],
  ["postgresql://u:p@localhost:5544/fragrance_test", "host localhost"],
  ["postgresql://u:p@127.0.0.1:5544/fragrance_dev", "nama database dev"],
  ["postgresql://u:p@127.0.0.1:5544/fragrance_test?host=127.0.0.1:5433", "parameter host override"],
  ["mysql://u:p@127.0.0.1:5544/fragrance_test", "protokol salah"],
  ["bukan url", "format tidak valid"],
];
for (const [input, label] of urlCases) {
  try { assertImportTargetUrl(input); console.log(`GAGAL diterima: ${label}`); failures++; }
  catch (error) { console.log(`OK ditolak: ${label} -> ${(error as Error).message}`); }
}
assertImportTargetUrl("postgresql://u:p@127.0.0.1:5544/fragrance_test?schema=public");
console.log("OK diterima: target test 127.0.0.1:5544/fragrance_test");

const ok: TargetIdentity = { db: "fragrance_test", port: "5544", markerTableExists: true };
const identityCases: [TargetIdentity, string | null, string][] = [
  [{ ...ok, db: "fragrance_dev" }, "fragrance_test", "identitas database dev"],
  [{ ...ok, port: "5433" }, "fragrance_test", "identitas port server 5433"],
  [{ ...ok, markerTableExists: false }, null, "marker table hilang"],
  [ok, null, "marker kosong"],
  [ok, "fragrance_dev", "marker salah"],
];
for (const [identity, marker, label] of identityCases) {
  try { assertTargetIdentity(identity, marker); console.log(`GAGAL diterima: ${label}`); failures++; }
  catch (error) { console.log(`OK ditolak: ${label} -> ${(error as Error).message}`); }
}
assertTargetIdentity(ok, "fragrance_test");
console.log("OK diterima: identitas dan marker test");

const unqualified = /(?<!public\.)import_target_marker/;

function mockClient(sqlLog: string[], shadowFirst: boolean): RawQueryClient {
  return {
    $queryRawUnsafe: async <T>(sql: string) => {
      sqlLog.push(sql);
      if (sql.includes("to_regclass")) return [{ db: "fragrance_test", port: "5544", marker_exists: true }] as T[];
      if (unqualified.test(sql)) return [{ value: "fragrance_dev" }] as T[];
      if (sql.includes(MARKER_TABLE)) return [{ value: shadowFirst ? "fragrance_dev" : "fragrance_test" }] as T[];
      throw new Error(`SQL tak dikenal: ${sql}`);
    },
  };
}

async function regression() {
  const log: string[] = [];
  try {
    const { identity, marker } = await readTargetIdentity(mockClient(log, false));
    assertTargetIdentity(identity, marker);
    const queried = log.filter(sql => sql.includes("import_target_marker"));
    if (queried.length === 2 && queried.every(sql => !unqualified.test(sql))) console.log("OK: kedua query marker memakai public.import_target_marker");
    else { console.log("GAGAL: query marker tanpa schema eksplisit"); failures++; }
  } catch (error) { console.log(`GAGAL: jalur normal ditolak -> ${(error as Error).message}`); failures++; }

  try {
    const { identity, marker } = await readTargetIdentity(mockClient([], true));
    assertTargetIdentity(identity, marker);
    console.log("GAGAL diterima: marker bayangan (tanpa schema) lolos"); failures++;
  } catch (error) { console.log(`OK ditolak: marker bayangan -> ${(error as Error).message}`); }

  for (const sql of [IDENTITY_SQL, MARKER_VALUE_SQL]) {
    if (unqualified.test(sql)) { console.log(`GAGAL: SQL tanpa schema: ${sql}`); failures++; }
  }
  console.log("OK: konstanta SQL tidak memuat nama tanpa schema");
}

regression().then(() => {
  if (failures) { console.log(`GAGAL: ${failures} kasus diterima padahal harus ditolak`); process.exitCode = 1; }
  else console.log("SEMUA KASUS SESUAI");
});
