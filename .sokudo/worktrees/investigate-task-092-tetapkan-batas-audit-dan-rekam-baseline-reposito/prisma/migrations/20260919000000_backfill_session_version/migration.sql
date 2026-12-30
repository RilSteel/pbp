-- Backfill sessionVersion (perbaikan logout-sendiri versi 0).
--
-- Latar: kolom "sessionVersion" lahir belakangan (migrasi
-- 20260805153746_add_rate_limit_and_session_version), jadi baris user lama
-- bisa masih NULL. jwt() callback di src/auth.ts menormalisasi NULL → 0 di
-- kedua sisi, tapi backfill ini yang bikin invariant itu permanen di DB:
-- sesudah migrasi ini, nilai NULL tidak mungkin muncul lagi (kolom NOT NULL
-- + DEFAULT 0). Idempoten — aman di-run ulang (WHERE IS NULL).
--
-- Nama tabel "users" (bukan "User"): model Prisma `User` di-map ke tabel
-- "users" via @@map, konsisten dengan migrasi sebelumnya yang pakai
-- ALTER TABLE "users".
UPDATE "users" SET "sessionVersion" = COALESCE("sessionVersion", 0) WHERE "sessionVersion" IS NULL;

-- Sabuk pengaman: pastikan DEFAULT 0 (sudah ada sejak migrasi asal,
-- ditegaskan lagi di sini biar insert berikutnya tidak pernah NULL).
ALTER TABLE "users" ALTER COLUMN "sessionVersion" SET DEFAULT 0;
