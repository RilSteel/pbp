import fs from "node:fs";
import path from "node:path";

const dir = process.argv[2];
if (!dir) {
  console.error("Pemakaian: node gen-report.mjs <folder-hasil>");
  process.exit(1);
}

const readJson = (name) => {
  const p = path.join(dir, name);
  if (!fs.existsSync(p)) return null;
  try {
    return JSON.parse(fs.readFileSync(p, "utf8"));
  } catch {
    return null;
  }
};

const statusMap = {};
const statusPath = path.join(dir, "status.txt");
if (fs.existsSync(statusPath)) {
  for (const line of fs.readFileSync(statusPath, "utf8").split("\n")) {
    const [k, v] = line.split("=");
    if (k && v !== undefined) statusMap[k.trim()] = v.trim();
  }
}

const label = (key) => {
  const v = statusMap[key];
  if (v === undefined) return "tidak dijalankan";
  if (v === "SKIP") return "dilewati";
  return v === "0" ? "LULUS" : `GAGAL (exit ${v})`;
};

const unit = readJson("unit.json");
const integ = readJson("integration.json");
const e2e = readJson("e2e.json");
const cov = readJson("coverage-summary.json");
const rel = (p) => path.relative(process.cwd(), p).replaceAll("\\", "/");

const out = [];
const push = (s = "") => out.push(s);

push("# Laporan Pengujian Fase D dan E");
push();
push(`Dibuat otomatis: ${new Date().toLocaleString("id-ID")}`);
push();

// 1. Ringkasan
push("## 1. Ringkasan");
push();
push("| Tahap | Status | Total test | Lulus | Gagal |");
push("| --- | --- | --- | --- | --- |");
const jestRow = (name, key, r) =>
  r
    ? `| ${name} | ${label(key)} | ${r.numTotalTests} | ${r.numPassedTests} | ${r.numFailedTests} |`
    : `| ${name} | ${label(key)} | - | - | - |`;
push(jestRow("Unit (white box dan unit)", "unit", unit));
push(jestRow("Integrasi", "integration", integ));
if (e2e?.stats) {
  const s = e2e.stats;
  const total = (s.expected ?? 0) + (s.unexpected ?? 0) + (s.skipped ?? 0);
  push(`| E2E (Playwright) | ${label("e2e")} | ${total} | ${s.expected ?? 0} | ${s.unexpected ?? 0} |`);
} else {
  push(`| E2E (Playwright) | ${label("e2e")} | - | - | - |`);
}
push();

// 2. White box kontak
push("## 2. Pengujian White Box");
push();
const kontak = unit?.testResults?.find((t) => rel(t.name).endsWith("contact-submit.test.ts"));
if (kontak) {
  push("Proses Kirim Pesan Kontak (`submitContact`):");
  push();
  push("| No | Nama test | Hasil |");
  push("| --- | --- | --- |");
  kontak.assertionResults.forEach((a, i) =>
    push(`| ${i + 1} | ${a.fullName ?? a.title} | ${a.status === "passed" ? "PASS" : "FAIL"} |`)
  );
} else {
  push("Test white box kontak tidak ditemukan di hasil unit.");
}
push();

// 3. Cakupan
push("## 3. Cakupan Kode");
push();
if (cov?.total) {
  const t = cov.total;
  push("| Jenis | Cakupan total |");
  push("| --- | --- |");
  push(`| Statement | ${t.statements.pct}% |`);
  push(`| Branch | ${t.branches.pct}% |`);
  push(`| Function | ${t.functions.pct}% |`);
  push(`| Line | ${t.lines.pct}% |`);
  push();
  push("Berkas yang tersentuh test:");
  push();
  push("| Berkas | Statement | Branch | Function | Line |");
  push("| --- | --- | --- | --- | --- |");
  Object.entries(cov)
    .filter(([k, v]) => k !== "total" && v.statements.pct > 0)
    .sort(([a], [b]) => a.localeCompare(b))
    .forEach(([k, v]) =>
      push(`| ${rel(k)} | ${v.statements.pct}% | ${v.branches.pct}% | ${v.functions.pct}% | ${v.lines.pct}% |`)
    );
} else {
  push("Ringkasan cakupan tidak tersedia.");
}
push();

// 4. Test gagal
push("## 4. Test yang Gagal");
push();
const failed = (unit?.testResults ?? []).flatMap((f) =>
  f.assertionResults
    .filter((a) => a.status === "failed")
    .map((a) => ({
      file: rel(f.name),
      title: a.fullName ?? a.title,
      msg: (a.failureMessages?.[0] ?? "").split("\n")[0],
    }))
);
if (failed.length === 0) push("Tidak ada.");
else failed.forEach((f) => push(`- ${f.file} > ${f.title}: ${f.msg}`));
push();

// 5. Catatan
push("## 5. Catatan dan Batasan");
push();
push("- Black box fungsional (E.1) tidak otomatis. Hasilnya diisi dari skenario uji manual.");
push("- Integrasi dan E2E hanya berjalan jika RUN_INTEGRATION=1 atau RUN_E2E=1 diset, dan butuh database test atau browser.");
push("- White box hanya mencakup proses yang sudah punya test di folder tests/. Proses lain perlu test tambahan.");
push();

fs.writeFileSync(path.join(dir, "LAPORAN-FASE-DE.md"), out.join("\n"));
console.log(`Laporan ditulis: ${path.join(dir, "LAPORAN-FASE-DE.md")}`);