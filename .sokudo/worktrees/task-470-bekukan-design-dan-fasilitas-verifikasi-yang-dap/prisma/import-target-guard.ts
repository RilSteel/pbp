
export const IMPORT_TARGET = { host: "127.0.0.1", port: "5544", database: "fragrance_test" } as const;

export function assertImportTargetUrl(raw: string | undefined): URL {
  if (!raw?.trim()) throw new Error("IMPORT_DATABASE_URL wajib tersedia; DATABASE_URL dan .env tidak dipakai importer");
  let url: URL;
  try { url = new URL(raw); } catch { throw new Error("IMPORT_DATABASE_URL tidak valid"); }
  if (url.protocol !== "postgresql:" && url.protocol !== "postgres:") throw new Error("IMPORT_DATABASE_URL harus postgresql://");
  if (url.hostname !== IMPORT_TARGET.host) throw new Error(`Host target ditolak: ${url.hostname}`);
  if (url.port !== IMPORT_TARGET.port) throw new Error(`Port target ditolak: ${url.port || "(default)"}`);
  if (url.pathname !== `/${IMPORT_TARGET.database}`) throw new Error(`Database target ditolak: ${url.pathname}`);
  for (const key of url.searchParams.keys()) {
    if (key !== "schema") throw new Error(`Parameter koneksi ditolak: ${key}`);
  }
  return url;
}

export type TargetIdentity = { db: string; port: string; markerTableExists: boolean };

export function assertTargetIdentity(identity: TargetIdentity, marker: string | null): void {
  if (identity.db !== IMPORT_TARGET.database) throw new Error(`Identitas database tidak sesuai: ${identity.db}`);
  if (identity.port !== IMPORT_TARGET.port) throw new Error(`Identitas port server tidak sesuai: ${identity.port}`);
  if (!identity.markerTableExists) throw new Error("Marker test import_target_marker tidak ada");
  if (marker !== IMPORT_TARGET.database) throw new Error(`Marker test tidak sesuai: ${marker ?? "(kosong)"}`);
}

export const MARKER_TABLE = "public.import_target_marker";
export const IDENTITY_SQL = `SELECT current_database()::text AS db, inet_server_port()::text AS port, to_regclass('${MARKER_TABLE}') IS NOT NULL AS marker_exists`;
export const MARKER_VALUE_SQL = `SELECT value FROM ${MARKER_TABLE} WHERE id = 1`;

export type RawQueryClient = { $queryRawUnsafe: <T>(sql: string) => Promise<T[]> };

export async function readTargetIdentity(client: RawQueryClient): Promise<{ identity: TargetIdentity; marker: string | null }> {
  const [row] = await client.$queryRawUnsafe<{ db: string; port: string; marker_exists: boolean }>(IDENTITY_SQL);
  if (!row) throw new Error("Identitas server tidak terbaca");
  const markerRows = row.marker_exists
    ? await client.$queryRawUnsafe<{ value: string }>(MARKER_VALUE_SQL)
    : [];
  return {
    identity: { db: row.db, port: row.port, markerTableExists: row.marker_exists },
    marker: markerRows[0]?.value ?? null,
  };
}
