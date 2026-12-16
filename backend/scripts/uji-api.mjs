// Uji API end-to-end (memanggil server sungguhan). Jalankan setelah `npm run seed` dan server hidup.
// Pakai: node scripts/uji-api.mjs   (BASE_URL default http://localhost:3000/api)
import jwt from "jsonwebtoken";
import fs from "node:fs";

const BASE = process.env.BASE_URL ?? "http://localhost:3000/api";
const SECRET = process.env.JWT_SECRET;// Uji API end-to-end (memanggil server sungguhan). Jalankan setelah `npm run seed` dan server hidup.
// Pakai: node scripts/uji-api.mjs   (BASE_URL default http://localhost:3000/api)
import jwt from "jsonwebtoken";
import fs from "node:fs";

const BASE = process.env.BASE_URL ?? "http://localhost:3000/api";
const SECRET = process.env.JWT_SECRET;
const hasil = [];
const ctx = {};

async function req(metode, path, { token, body, raw, headers = {} } = {}) {
  const h = { ...headers };
  if (token) h.Authorization = `Bearer ${token}`;
  if (body !== undefined || raw !== undefined) h["Content-Type"] = "application/json";
  const r = await fetch(BASE + path, { method: metode, headers: h, body: raw ?? (body !== undefined ? JSON.stringify(body) : undefined) });
  const teks = await r.text();
  let json = null;
  try { json = JSON.parse(teks); } catch {}
  return { status: r.status, json, teks, headers: r.headers };
}

function catat(id, lulus, aktual) {
  hasil.push({ id, lulus, aktual });
  console.log(`${lulus ? "✔" : "✘"} ${id} | ${aktual}`);
}
const uji = (id, kondisi, aktual) => catat(id, !!kondisi, aktual);
const ringkas = (r) => `${r.status} ${r.json?.message ?? (r.json?.success ? "success" : "")}`.trim();

async function main() {
  // ===== A. Sistem & Autentikasi =====
  let r = await req("GET", "/health");
  uji("API-01", r.status === 200 && r.json?.success === true, ringkas(r));

  const emailBaru = `tester${Date.now()}@perpus.test`;
  r = await req("POST", "/auth/register", { body: { nama: "Tester Uji", email: emailBaru, password: "rahasia123", nim: String(Date.now()).slice(-10) } });
  uji("API-02", r.status === 201 && r.json?.data?.role === "mahasiswa" && !("password" in r.json.data) && !r.teks.includes("$2"), `${r.status}, role=${r.json?.data?.role}, tanpa password`);

  const email2 = `tester2_${Date.now()}@perpus.test`;
  r = await req("POST", "/auth/register", { body: { nama: "Coba Admin", email: email2, password: "rahasia123", role: "admin" } });
  uji("API-03", r.status === 201 && r.json?.data?.role === "mahasiswa", `${r.status}, role tersimpan=${r.json?.data?.role}`);

  r = await req("POST", "/auth/register", { body: { nama: "Tester Uji", email: emailBaru.toUpperCase(), password: "rahasia123" } });
  uji("API-04", r.status === 409, ringkas(r));

  r = await req("POST", "/auth/register", { body: { nama: "Budi Santoso", email: "budi.pendek@perpus.test", password: "123" } });
  uji("API-05", r.status === 400 && r.json?.errors?.some((e) => e.field === "password"), `${r.status}, errors=${JSON.stringify(r.json?.errors)}`);

  r = await req("POST", "/auth/login", { body: { email: "admin@perpus.test", password: process.env.ADMIN_PASSWORD } });
  ctx.tokenAdmin = r.json?.data?.token;
  const r6b = await req("POST", "/auth/login", { body: { email: "mahasiswa1@perpus.test", password: "Mahasiswa123" } });
  ctx.tokenMhs = r6b.json?.data?.token;
  uji("API-06", r.status === 200 && ctx.tokenAdmin && r.json.data.anggota?.role === "admin" && !("password" in r.json.data.anggota) && ctx.tokenMhs, `${r.status}, token ada, anggota.role=${r.json?.data?.anggota?.role}`);

  const salah = await req("POST", "/auth/login", { body: { email: "admin@perpus.test", password: "salahsalah" } });
  uji("API-07", salah.status === 401, ringkas(salah));
  const takAda = await req("POST", "/auth/login", { body: { email: "tidakada@perpus.test", password: "salahsalah" } });
  uji("API-08", takAda.status === 401 && takAda.json.message === salah.json.message, `${ringkas(takAda)} (pesan identik dengan API-07: ${takAda.json?.message === salah.json?.message})`);

  r = await req("GET", "/auth/me", { token: ctx.tokenAdmin });
  uji("API-09", r.status === 200 && r.json?.data?.email === "admin@perpus.test", `${r.status}, email=${r.json?.data?.email}`);
  r = await req("GET", "/auth/me");
  uji("API-10", r.status === 401, ringkas(r));
  const rusak = await req("GET", "/auth/me", { token: "abc.def.ghi" });
  const kedaluwarsa = jwt.sign({ sub: "1", role: "admin" }, SECRET, { expiresIn: -10 });
  const kdl = await req("GET", "/auth/me", { token: kedaluwarsa });
  uji("API-11", rusak.status === 401 && kdl.status === 401, `token rusak: ${ringkas(rusak)}; kedaluwarsa: ${ringkas(kdl)}`);

  // ===== B. Buku =====
  r = await req("GET", "/buku");
  uji("API-12", r.status === 200 && Array.isArray(r.json?.data) && r.json.data.length > 0 && r.json.meta?.total >= 20, `${r.status}, ${r.json?.data?.length} item, total=${r.json?.meta?.total}`);
  r = await req("GET", "/buku?q=rest");
  uji("API-13", r.status === 200 && r.json.data.length >= 1 && r.json.data.every((b) => /rest/i.test(`${b.judul} ${b.penulis} ${b.isbn}`)), `${r.status}, ${r.json?.data?.length} cocok: ${r.json?.data?.map((b) => b.judul).join("; ")}`);
  r = await req("GET", "/buku?kategori=Jaringan");
  uji("API-14", r.status === 200 && r.json.data.length === 3 && r.json.data.every((b) => b.kategori === "Jaringan"), `${r.status}, ${r.json?.data?.length} buku kategori Jaringan`);
  r = await req("GET", "/buku/1");
  uji("API-15", r.status === 200 && r.json?.data?.id === 1, `${r.status}, judul=${r.json?.data?.judul}`);
  r = await req("GET", "/buku/9999");
  uji("API-16", r.status === 404, ringkas(r));
  r = await req("GET", "/buku/abc");
  uji("API-17", r.status === 400 && r.json?.errors, `${r.status}, ${JSON.stringify(r.json?.errors)}`);

  const isbnBaru = `978-0-${String(Date.now()).slice(-8)}`;
  r = await req("POST", "/buku", { token: ctx.tokenAdmin, body: { judul: "Buku Uji API", penulis: "Penguji", isbn: isbnBaru, kategori: "Uji", stok: 2 } });
  ctx.bukuId = r.json?.data?.id;
  uji("API-18", r.status === 201 && ctx.bukuId, `${r.status}, id=${ctx.bukuId}`);
  r = await req("POST", "/buku", { token: ctx.tokenAdmin, body: {} });
  uji("API-19", r.status === 400 && r.json?.errors?.length >= 3, `${r.status}, errors=${JSON.stringify(r.json?.errors)}`);
  r = await req("POST", "/buku", { token: ctx.tokenAdmin, body: { judul: "X", penulis: "Y", isbn: "978-neg", stok: -5 } });
  uji("API-20", r.status === 400 && r.json?.errors?.some((e) => e.field === "stok"), `${r.status}, ${JSON.stringify(r.json?.errors)}`);
  r = await req("POST", "/buku", { token: ctx.tokenAdmin, body: { judul: "Dup", penulis: "Y", isbn: isbnBaru, stok: 1 } });
  uji("API-21", r.status === 409 && /ISBN/.test(r.json?.message), ringkas(r));
  r = await req("POST", "/buku", { token: ctx.tokenMhs, body: { judul: "Dup", penulis: "Y", isbn: "978-x-1", stok: 1 } });
  uji("API-22", r.status === 403, ringkas(r));
  r = await req("POST", "/buku", { body: { judul: "Dup", penulis: "Y", isbn: "978-x-2", stok: 1 } });
  uji("API-23", r.status === 401, ringkas(r));
  r = await req("PUT", `/buku/${ctx.bukuId}`, { token: ctx.tokenAdmin, body: { judul: "Buku Uji API (Revisi)", penulis: "Penguji", isbn: isbnBaru, kategori: "Uji", stok: 4 } });
  uji("API-24", r.status === 200 && r.json?.data?.judul === "Buku Uji API (Revisi)" && r.json.data.stok === 4, `${r.status}, judul=${r.json?.data?.judul}, stok=${r.json?.data?.stok}`);
  r = await req("PUT", "/buku/9999", { token: ctx.tokenAdmin, body: { judul: "X", penulis: "Y", isbn: "978-x-3", stok: 1 } });
  uji("API-25", r.status === 404, ringkas(r));
  r = await req("DELETE", `/buku/${ctx.bukuId}`, { token: ctx.tokenAdmin });
  const cekHapus = await req("GET", `/buku/${ctx.bukuId}`);
  uji("API-26", r.status === 200 && r.json?.success === true && cekHapus.status === 404, `${ringkas(r)}; GET sesudahnya ${cekHapus.status}`);
  r = await req("DELETE", "/buku/1", { token: ctx.tokenAdmin });
  uji("API-27", r.status === 409, ringkas(r));
  r = await req("DELETE", "/buku/2", { token: ctx.tokenMhs });
  uji("API-28", r.status === 403, ringkas(r));

  // ===== C. Anggota =====
  r = await req("GET", "/anggota", { token: ctx.tokenAdmin });
  uji("API-29", r.status === 200 && r.json.data.length >= 6 && !/password|\$2[aby]\$/.test(r.teks), `${r.status}, ${r.json?.data?.length} anggota, tanpa field password`);
  r = await req("GET", "/anggota", { token: ctx.tokenMhs });
  uji("API-30", r.status === 403, ringkas(r));
  r = await req("POST", "/anggota", { token: ctx.tokenAdmin, body: { nama: "Anggota Baru Uji", email: `baru${Date.now()}@perpus.test`, password: "rahasia123", nim: null } });
  ctx.anggotaId = r.json?.data?.id;
  uji("API-31", r.status === 201 && ctx.anggotaId && r.json.data.role === "mahasiswa" && !("password" in r.json.data), `${r.status}, id=${ctx.anggotaId}`);
  r = await req("PUT", `/anggota/${ctx.anggotaId}`, { token: ctx.tokenAdmin, body: { nama: "Anggota Uji Diubah", email: r.json?.data?.email, nim: "1462400999", role: "mahasiswa" } });
  uji("API-32", r.status === 200 && r.json?.data?.nama === "Anggota Uji Diubah" && r.json.data.nim === "1462400999", `${r.status}, nama=${r.json?.data?.nama}`);
  r = await req("DELETE", "/anggota/2", { token: ctx.tokenAdmin });
  uji("API-33", r.status === 409, ringkas(r));
  r = await req("DELETE", `/anggota/${ctx.anggotaId}`, { token: ctx.tokenAdmin });
  uji("API-34", r.status === 200 && r.json?.success === true, ringkas(r));

  // ===== D. Peminjaman & Stok =====
  const stok = async (id) => (await req("GET", `/buku/${id}`)).json.data.stok;
  const s3 = await stok(3);
  r = await req("POST", "/peminjaman", { token: ctx.tokenAdmin, body: { anggotaId: 6, bukuId: 3 } });
  ctx.pinjamId = r.json?.data?.id;
  const s3b = await stok(3);
  const jt = r.json?.data?.tanggalJatuhTempo, tp = r.json?.data?.tanggalPinjam;
  const selisih = (new Date(jt) - new Date(tp)) / 86400000;
  uji("API-35", r.status === 201 && s3b === s3 - 1 && selisih === 7 && r.json.data.status === "dipinjam", `${r.status}, stok ${s3} -> ${s3b}, jatuh tempo = pinjam + ${selisih} hari`);
  r = await req("POST", "/peminjaman", { token: ctx.tokenAdmin, body: { anggotaId: 9999, bukuId: 3 } });
  uji("API-36", r.status === 404, ringkas(r));
  r = await req("POST", "/peminjaman", { token: ctx.tokenAdmin, body: { anggotaId: 6, bukuId: 9999 } });
  uji("API-37", r.status === 404, ringkas(r));
  const s9 = await stok(9);
  r = await req("POST", "/peminjaman", { token: ctx.tokenAdmin, body: { anggotaId: 3, bukuId: 9 } });
  uji("API-38", r.status === 400 && s9 === 0 && (await stok(9)) === 0, `${ringkas(r)}; stok tetap ${await stok(9)}`);
  // API-40 lebih dulu: anggota 5 (mahasiswa3? id 5 = mahasiswa4) masih memegang buku 13 (terlambat)
  r = await req("POST", "/peminjaman", { token: ctx.tokenAdmin, body: { anggotaId: 5, bukuId: 13 } });
  uji("API-40", r.status === 400 && /sama/i.test(r.json?.message), ringkas(r));
  // API-39: anggota 6 sudah 1 aktif (buku 3); tambah 2 lagi lalu coba ke-4
  const p2 = await req("POST", "/peminjaman", { token: ctx.tokenAdmin, body: { anggotaId: 6, bukuId: 4 } });
  const p3 = await req("POST", "/peminjaman", { token: ctx.tokenAdmin, body: { anggotaId: 6, bukuId: 7 } });
  const s8 = await stok(8);
  r = await req("POST", "/peminjaman", { token: ctx.tokenAdmin, body: { anggotaId: 6, bukuId: 8 } });
  uji("API-39", p2.status === 201 && p3.status === 201 && r.status === 400 && /batas|maksimal/i.test(r.json?.message) && (await stok(8)) === s8, `pinjaman ke-2: ${p2.status}, ke-3: ${p3.status}, ke-4: ${ringkas(r)}; stok buku 8 tetap ${s8}`);
  r = await req("POST", "/peminjaman", { token: ctx.tokenMhs, body: { anggotaId: 2, bukuId: 5 } });
  uji("API-41", r.status === 403, ringkas(r));

  r = await req("PUT", `/peminjaman/${ctx.pinjamId}`, { token: ctx.tokenAdmin, body: {} });
  const s3c = await stok(3);
  uji("API-42", r.status === 200 && r.json?.data?.status === "dikembalikan" && r.json.data.tanggalKembali && s3c === s3, `${r.status}, status=${r.json?.data?.status}, stok ${s3b} -> ${s3c}`);
  r = await req("PUT", `/peminjaman/${ctx.pinjamId}`, { token: ctx.tokenAdmin, body: {} });
  const s3d = await stok(3);
  uji("API-43", r.status === 400 && /sudah dikembalikan/i.test(r.json?.message) && s3d === s3c, `${ringkas(r)}; stok tetap ${s3d}`);

  const lama = await req("GET", "/peminjaman/5", { token: ctx.tokenAdmin });
  const jtLama = lama.json.data.tanggalJatuhTempo;
  const kembaliTgl = new Date(new Date(jtLama).getTime() + 3 * 86400000).toISOString().slice(0, 10);
  r = await req("PUT", "/peminjaman/5", { token: ctx.tokenAdmin, body: { tanggalKembali: kembaliTgl } });
  uji("API-44", lama.json.data.terlambat === true && lama.json.data.dendaBerjalan > 0 && r.status === 200 && r.json.data.denda === 3000, `sebelum: terlambat=${lama.json.data.terlambat}, dendaBerjalan=${lama.json.data.dendaBerjalan}; jatuh tempo ${jtLama}, kembali ${kembaliTgl} -> denda ${r.json?.data?.denda}`);

  r = await req("GET", "/peminjaman", { token: ctx.tokenAdmin });
  uji("API-45", r.status === 200 && r.json.data.length >= 5 && r.json.data[0].anggota?.nama && r.json.data[0].buku?.judul && "terlambat" in r.json.data[0], `${r.status}, ${r.json?.data?.length} peminjaman, relasi & penanda terlambat ada`);
  r = await req("GET", "/peminjaman?anggotaId=3", { token: ctx.tokenMhs });
  uji("API-46", r.status === 200 && r.json.data.length >= 1 && r.json.data.every((p) => p.anggotaId === 2), `${r.status}, ${r.json?.data?.length} item semua milik anggota 2 (query anggotaId=3 diabaikan)`);
  r = await req("GET", "/peminjaman/2", { token: ctx.tokenMhs });
  uji("API-47", r.status === 403, ringkas(r));

  // ===== E. Keamanan & Galat =====
  r = await req("GET", `/buku?q=${encodeURIComponent("' OR '1'='1")}`);
  const sesudah = await req("GET", "/buku");
  uji("API-48", r.status === 200 && r.json.data.length === 0 && sesudah.json.meta.total >= 20, `${r.status}, hasil ${r.json?.data?.length} item; tabel utuh (total ${sesudah.json?.meta?.total})`);
  r = await req("POST", "/auth/login", { raw: '{"email": "a@b.c", "password": ' });
  uji("API-49", r.status === 400 && r.json?.success === false && !r.teks.includes("<html"), `${r.status}, ${r.teks.slice(0, 80)}`);
  r = await req("GET", "/tidak-ada");
  uji("API-50", r.status === 404 && r.json?.success === false, `${r.status}, ${r.json?.message}`);
  const jahat = await fetch(BASE + "/buku", { headers: { Origin: "http://evil.example" } });
  const sah = await fetch(BASE + "/buku", { headers: { Origin: "http://localhost:5173" } });
  const pre = await fetch(BASE + "/buku", { method: "OPTIONS", headers: { Origin: "http://localhost:5173", "Access-Control-Request-Method": "POST", "Access-Control-Request-Headers": "authorization,content-type" } });
  uji("API-51", jahat.headers.get("access-control-allow-origin") === null && sah.headers.get("access-control-allow-origin") === "http://localhost:5173" && /authorization/i.test(pre.headers.get("access-control-allow-headers") ?? ""), `origin asing: ACAO=${jahat.headers.get("access-control-allow-origin")}; origin sah: ACAO=${sah.headers.get("access-control-allow-origin")}; preflight izinkan header: ${pre.headers.get("access-control-allow-headers")}`);

  // ===== Uji tambahan (di luar 53 kasus) =====
  r = await req("POST", "/buku", { token: ctx.tokenAdmin, body: { judul: "Buku Stok Satu", penulis: "Uji", isbn: `978-1-${String(Date.now()).slice(-8)}`, kategori: "Uji", stok: 1 } });
  const bid = r.json.data.id;
  const [a, b] = await Promise.all([
    req("POST", "/peminjaman", { token: ctx.tokenAdmin, body: { anggotaId: 4, bukuId: bid } }),
    req("POST", "/peminjaman", { token: ctx.tokenAdmin, body: { anggotaId: 5, bukuId: bid } }),
  ]);
  const kode = [a.status, b.status].sort();
  uji("EX-01 (konkurensi stok)", kode[0] === 201 && kode[1] === 400 && (await stok(bid)) === 0, `dua permintaan bersamaan -> ${a.status} & ${b.status}; stok akhir ${await stok(bid)}`);
  r = await req("GET", "/dashboard/ringkasan", { token: ctx.tokenAdmin });
  uji("EX-02 (dashboard admin)", r.status === 200 && r.json.data.totalBuku >= 20 && Array.isArray(r.json.data.bukuPopuler), `${r.status}, ${JSON.stringify(r.json?.data)}`);
  r = await req("GET", "/dashboard/ringkasan", { token: ctx.tokenMhs });
  uji("EX-03 (dashboard mahasiswa ditolak)", r.status === 403, ringkas(r));
  r = await req("PUT", "/auth/me", { token: ctx.tokenMhs, body: { nama: "Ahmad Fauzi", nim: "1462400101" } });
  uji("EX-04 (ubah profil sendiri)", r.status === 200 && r.json.data.nama === "Ahmad Fauzi", ringkas(r));
  r = await req("GET", "/buku?sort=judul&order=desc&limit=5&page=2");
  uji("EX-05 (sort/pagination)", r.status === 200 && r.json.data.length === 5 && r.json.meta.page === 2, `${r.status}, meta=${JSON.stringify(r.json?.meta)}`);
  r = await req("GET", "/buku?sort=password");
  uji("EX-06 (sort di luar whitelist)", r.status === 400, ringkas(r));
  r = await req("GET", "/buku?q=%25");
  uji("EX-07 (karakter % di pencarian dianggap teks)", r.status === 200 && r.json.data.length === 0, `${r.status}, ${r.json?.data?.length} hasil`);

  r = await req("GET", "/anggota/2", { token: ctx.tokenAdmin });
  const r404 = await req("GET", "/anggota/9999", { token: ctx.tokenAdmin });
  uji("EX-08 (detail anggota)", r.status === 200 && r.json.data.id === 2 && !("password" in r.json.data) && r404.status === 404, `${r.status} tanpa password; id tidak ada -> ${r404.status}`);

  const gagal = hasil.filter((h) => !h.lulus);
  console.log(`\nTOTAL: ${hasil.length} uji, ${hasil.length - gagal.length} lulus, ${gagal.length} gagal`);
  fs.writeFileSync(process.env.HASIL_JSON ?? "/tmp/hasil-uji.json", JSON.stringify(hasil, null, 2));
  process.exit(gagal.length ? 1 : 0);
}

main().catch((e) => { console.error("Skrip uji error:", e); process.exit(2); });

// Uji API end-to-end (memanggil server sungguhan). Jalankan setelah `npm run seed` dan server hidup.
// Pakai: node scripts/uji-api.mjs   (BASE_URL default http://localhost:3000/api)
import jwt from "jsonwebtoken";
import fs from "node:fs";

const BASE = process.env.BASE_URL ?? "http://localhost:3000/api";
const SECRET = process.env.JWT_SECRET;
const hasil = [];
const ctx = {};

async function req(metode, path, { token, body, raw, headers = {} } = {}) {
  const h = { ...headers };
  if (token) h.Authorization = `Bearer ${token}`;
  if (body !== undefined || raw !== undefined) h["Content-Type"] = "application/json";
  const r = await fetch(BASE + path, { method: metode, headers: h, body: raw ?? (body !== undefined ? JSON.stringify(body) : undefined) });
  const teks = await r.text();
  let json = null;
  try { json = JSON.parse(teks); } catch {}
  return { status: r.status, json, teks, headers: r.headers };
}

function catat(id, lulus, aktual) {
  hasil.push({ id, lulus, aktual });
  console.log(`${lulus ? "✔" : "✘"} ${id} | ${aktual}`);
}
const uji = (id, kondisi, aktual) => catat(id, !!kondisi, aktual);
const ringkas = (r) => `${r.status} ${r.json?.message ?? (r.json?.success ? "success" : "")}`.trim();

async function main() {
  // ===== A. Sistem & Autentikasi =====
  let r = await req("GET", "/health");
  uji("API-01", r.status === 200 && r.json?.success === true, ringkas(r));

  const emailBaru = `tester${Date.now()}@perpus.test`;
  r = await req("POST", "/auth/register", { body: { nama: "Tester Uji", email: emailBaru, password: "rahasia123", nim: String(Date.now()).slice(-10) } });
  uji("API-02", r.status === 201 && r.json?.data?.role === "mahasiswa" && !("password" in r.json.data) && !r.teks.includes("$2"), `${r.status}, role=${r.json?.data?.role}, tanpa password`);

  const email2 = `tester2_${Date.now()}@perpus.test`;
  r = await req("POST", "/auth/register", { body: { nama: "Coba Admin", email: email2, password: "rahasia123", role: "admin" } });
  uji("API-03", r.status === 201 && r.json?.data?.role === "mahasiswa", `${r.status}, role tersimpan=${r.json?.data?.role}`);

  r = await req("POST", "/auth/register", { body: { nama: "Tester Uji", email: emailBaru.toUpperCase(), password: "rahasia123" } });
  uji("API-04", r.status === 409, ringkas(r));

  r = await req("POST", "/auth/register", { body: { nama: "Budi Santoso", email: "budi.pendek@perpus.test", password: "123" } });
  uji("API-05", r.status === 400 && r.json?.errors?.some((e) => e.field === "password"), `${r.status}, errors=${JSON.stringify(r.json?.errors)}`);

  r = await req("POST", "/auth/login", { body: { email: "admin@perpus.test", password: process.env.ADMIN_PASSWORD } });
  ctx.tokenAdmin = r.json?.data?.token;
  const r6b = await req("POST", "/auth/login", { body: { email: "mahasiswa1@perpus.test", password: "Mahasiswa123" } });
  ctx.tokenMhs = r6b.json?.data?.token;
  uji("API-06", r.status === 200 && ctx.tokenAdmin && r.json.data.anggota?.role === "admin" && !("password" in r.json.data.anggota) && ctx.tokenMhs, `${r.status}, token ada, anggota.role=${r.json?.data?.anggota?.role}`);

  const salah = await req("POST", "/auth/login", { body: { email: "admin@perpus.test", password: "salahsalah" } });
  uji("API-07", salah.status === 401, ringkas(salah));
  const takAda = await req("POST", "/auth/login", { body: { email: "tidakada@perpus.test", password: "salahsalah" } });
  uji("API-08", takAda.status === 401 && takAda.json.message === salah.json.message, `${ringkas(takAda)} (pesan identik dengan API-07: ${takAda.json?.message === salah.json?.message})`);

  r = await req("GET", "/auth/me", { token: ctx.tokenAdmin });
  uji("API-09", r.status === 200 && r.json?.data?.email === "admin@perpus.test", `${r.status}, email=${r.json?.data?.email}`);
  r = await req("GET", "/auth/me");
  uji("API-10", r.status === 401, ringkas(r));
  const rusak = await req("GET", "/auth/me", { token: "abc.def.ghi" });
  const kedaluwarsa = jwt.sign({ sub: "1", role: "admin" }, SECRET, { expiresIn: -10 });
  const kdl = await req("GET", "/auth/me", { token: kedaluwarsa });
  uji("API-11", rusak.status === 401 && kdl.status === 401, `token rusak: ${ringkas(rusak)}; kedaluwarsa: ${ringkas(kdl)}`);

  // ===== B. Buku =====
  r = await req("GET", "/buku");
  uji("API-12", r.status === 200 && Array.isArray(r.json?.data) && r.json.data.length > 0 && r.json.meta?.total >= 20, `${r.status}, ${r.json?.data?.length} item, total=${r.json?.meta?.total}`);
  r = await req("GET", "/buku?q=rest");
  uji("API-13", r.status === 200 && r.json.data.length >= 1 && r.json.data.every((b) => /rest/i.test(`${b.judul} ${b.penulis} ${b.isbn}`)), `${r.status}, ${r.json?.data?.length} cocok: ${r.json?.data?.map((b) => b.judul).join("; ")}`);
  r = await req("GET", "/buku?kategori=Jaringan");
  uji("API-14", r.status === 200 && r.json.data.length === 3 && r.json.data.every((b) => b.kategori === "Jaringan"), `${r.status}, ${r.json?.data?.length} buku kategori Jaringan`);
  r = await req("GET", "/buku/1");
  uji("API-15", r.status === 200 && r.json?.data?.id === 1, `${r.status}, judul=${r.json?.data?.judul}`);
  r = await req("GET", "/buku/9999");
  uji("API-16", r.status === 404, ringkas(r));
  r = await req("GET", "/buku/abc");
  uji("API-17", r.status === 400 && r.json?.errors, `${r.status}, ${JSON.stringify(r.json?.errors)}`);

  const isbnBaru = `978-0-${String(Date.now()).slice(-8)}`;
  r = await req("POST", "/buku", { token: ctx.tokenAdmin, body: { judul: "Buku Uji API", penulis: "Penguji", isbn: isbnBaru, kategori: "Uji", stok: 2 } });
  ctx.bukuId = r.json?.data?.id;
  uji("API-18", r.status === 201 && ctx.bukuId, `${r.status}, id=${ctx.bukuId}`);
  r = await req("POST", "/buku", { token: ctx.tokenAdmin, body: {} });
  uji("API-19", r.status === 400 && r.json?.errors?.length >= 3, `${r.status}, errors=${JSON.stringify(r.json?.errors)}`);
  r = await req("POST", "/buku", { token: ctx.tokenAdmin, body: { judul: "X", penulis: "Y", isbn: "978-neg", stok: -5 } });
  uji("API-20", r.status === 400 && r.json?.errors?.some((e) => e.field === "stok"), `${r.status}, ${JSON.stringify(r.json?.errors)}`);
  r = await req("POST", "/buku", { token: ctx.tokenAdmin, body: { judul: "Dup", penulis: "Y", isbn: isbnBaru, stok: 1 } });
  uji("API-21", r.status === 409 && /ISBN/.test(r.json?.message), ringkas(r));
  r = await req("POST", "/buku", { token: ctx.tokenMhs, body: { judul: "Dup", penulis: "Y", isbn: "978-x-1", stok: 1 } });
  uji("API-22", r.status === 403, ringkas(r));
  r = await req("POST", "/buku", { body: { judul: "Dup", penulis: "Y", isbn: "978-x-2", stok: 1 } });
  uji("API-23", r.status === 401, ringkas(r));
  r = await req("PUT", `/buku/${ctx.bukuId}`, { token: ctx.tokenAdmin, body: { judul: "Buku Uji API (Revisi)", penulis: "Penguji", isbn: isbnBaru, kategori: "Uji", stok: 4 } });
  uji("API-24", r.status === 200 && r.json?.data?.judul === "Buku Uji API (Revisi)" && r.json.data.stok === 4, `${r.status}, judul=${r.json?.data?.judul}, stok=${r.json?.data?.stok}`);
  r = await req("PUT", "/buku/9999", { token: ctx.tokenAdmin, body: { judul: "X", penulis: "Y", isbn: "978-x-3", stok: 1 } });
  uji("API-25", r.status === 404, ringkas(r));
  r = await req("DELETE", `/buku/${ctx.bukuId}`, { token: ctx.tokenAdmin });
  const cekHapus = await req("GET", `/buku/${ctx.bukuId}`);
  uji("API-26", r.status === 200 && r.json?.success === true && cekHapus.status === 404, `${ringkas(r)}; GET sesudahnya ${cekHapus.status}`);
  r = await req("DELETE", "/buku/1", { token: ctx.tokenAdmin });
  uji("API-27", r.status === 409, ringkas(r));
  r = await req("DELETE", "/buku/2", { token: ctx.tokenMhs });
  uji("API-28", r.status === 403, ringkas(r));

  // ===== C. Anggota =====
  r = await req("GET", "/anggota", { token: ctx.tokenAdmin });
  uji("API-29", r.status === 200 && r.json.data.length >= 6 && !/password|\$2[aby]\$/.test(r.teks), `${r.status}, ${r.json?.data?.length} anggota, tanpa field password`);
  r = await req("GET", "/anggota", { token: ctx.tokenMhs });
  uji("API-30", r.status === 403, ringkas(r));
  r = await req("POST", "/anggota", { token: ctx.tokenAdmin, body: { nama: "Anggota Baru Uji", email: `baru${Date.now()}@perpus.test`, password: "rahasia123", nim: null } });
  ctx.anggotaId = r.json?.data?.id;
  uji("API-31", r.status === 201 && ctx.anggotaId && r.json.data.role === "mahasiswa" && !("password" in r.json.data), `${r.status}, id=${ctx.anggotaId}`);
  r = await req("PUT", `/anggota/${ctx.anggotaId}`, { token: ctx.tokenAdmin, body: { nama: "Anggota Uji Diubah", email: r.json?.data?.email, nim: "1462400999", role: "mahasiswa" } });
  uji("API-32", r.status === 200 && r.json?.data?.nama === "Anggota Uji Diubah" && r.json.data.nim === "1462400999", `${r.status}, nama=${r.json?.data?.nama}`);
  r = await req("DELETE", "/anggota/2", { token: ctx.tokenAdmin });
  uji("API-33", r.status === 409, ringkas(r));
  r = await req("DELETE", `/anggota/${ctx.anggotaId}`, { token: ctx.tokenAdmin });
  uji("API-34", r.status === 200 && r.json?.success === true, ringkas(r));

  // ===== D. Peminjaman & Stok =====
  const stok = async (id) => (await req("GET", `/buku/${id}`)).json.data.stok;
  const s3 = await stok(3);
  r = await req("POST", "/peminjaman", { token: ctx.tokenAdmin, body: { anggotaId: 6, bukuId: 3 } });
  ctx.pinjamId = r.json?.data?.id;
  const s3b = await stok(3);
  const jt = r.json?.data?.tanggalJatuhTempo, tp = r.json?.data?.tanggalPinjam;
  const selisih = (new Date(jt) - new Date(tp)) / 86400000;
  uji("API-35", r.status === 201 && s3b === s3 - 1 && selisih === 7 && r.json.data.status === "dipinjam", `${r.status}, stok ${s3} -> ${s3b}, jatuh tempo = pinjam + ${selisih} hari`);
  r = await req("POST", "/peminjaman", { token: ctx.tokenAdmin, body: { anggotaId: 9999, bukuId: 3 } });
  uji("API-36", r.status === 404, ringkas(r));
  r = await req("POST", "/peminjaman", { token: ctx.tokenAdmin, body: { anggotaId: 6, bukuId: 9999 } });
  uji("API-37", r.status === 404, ringkas(r));
  const s9 = await stok(9);
  r = await req("POST", "/peminjaman", { token: ctx.tokenAdmin, body: { anggotaId: 3, bukuId: 9 } });
  uji("API-38", r.status === 400 && s9 === 0 && (await stok(9)) === 0, `${ringkas(r)}; stok tetap ${await stok(9)}`);
  // API-40 lebih dulu: anggota 5 (mahasiswa3? id 5 = mahasiswa4) masih memegang buku 13 (terlambat)
  r = await req("POST", "/peminjaman", { token: ctx.tokenAdmin, body: { anggotaId: 5, bukuId: 13 } });
  uji("API-40", r.status === 400 && /sama/i.test(r.json?.message), ringkas(r));
  // API-39: anggota 6 sudah 1 aktif (buku 3); tambah 2 lagi lalu coba ke-4
  const p2 = await req("POST", "/peminjaman", { token: ctx.tokenAdmin, body: { anggotaId: 6, bukuId: 4 } });
  const p3 = await req("POST", "/peminjaman", { token: ctx.tokenAdmin, body: { anggotaId: 6, bukuId: 7 } });
  const s8 = await stok(8);
  r = await req("POST", "/peminjaman", { token: ctx.tokenAdmin, body: { anggotaId: 6, bukuId: 8 } });
  uji("API-39", p2.status === 201 && p3.status === 201 && r.status === 400 && /batas|maksimal/i.test(r.json?.message) && (await stok(8)) === s8, `pinjaman ke-2: ${p2.status}, ke-3: ${p3.status}, ke-4: ${ringkas(r)}; stok buku 8 tetap ${s8}`);
  r = await req("POST", "/peminjaman", { token: ctx.tokenMhs, body: { anggotaId: 2, bukuId: 5 } });
  uji("API-41", r.status === 403, ringkas(r));

  r = await req("PUT", `/peminjaman/${ctx.pinjamId}`, { token: ctx.tokenAdmin, body: {} });
  const s3c = await stok(3);
  uji("API-42", r.status === 200 && r.json?.data?.status === "dikembalikan" && r.json.data.tanggalKembali && s3c === s3, `${r.status}, status=${r.json?.data?.status}, stok ${s3b} -> ${s3c}`);
  r = await req("PUT", `/peminjaman/${ctx.pinjamId}`, { token: ctx.tokenAdmin, body: {} });
  const s3d = await stok(3);
  uji("API-43", r.status === 400 && /sudah dikembalikan/i.test(r.json?.message) && s3d === s3c, `${ringkas(r)}; stok tetap ${s3d}`);

  const lama = await req("GET", "/peminjaman/5", { token: ctx.tokenAdmin });
  const jtLama = lama.json.data.tanggalJatuhTempo;
  const kembaliTgl = new Date(new Date(jtLama).getTime() + 3 * 86400000).toISOString().slice(0, 10);
  r = await req("PUT", "/peminjaman/5", { token: ctx.tokenAdmin, body: { tanggalKembali: kembaliTgl } });
  uji("API-44", lama.json.data.terlambat === true && lama.json.data.dendaBerjalan > 0 && r.status === 200 && r.json.data.denda === 3000, `sebelum: terlambat=${lama.json.data.terlambat}, dendaBerjalan=${lama.json.data.dendaBerjalan}; jatuh tempo ${jtLama}, kembali ${kembaliTgl} -> denda ${r.json?.data?.denda}`);

  r = await req("GET", "/peminjaman", { token: ctx.tokenAdmin });
  uji("API-45", r.status === 200 && r.json.data.length >= 5 && r.json.data[0].anggota?.nama && r.json.data[0].buku?.judul && "terlambat" in r.json.data[0], `${r.status}, ${r.json?.data?.length} peminjaman, relasi & penanda terlambat ada`);
  r = await req("GET", "/peminjaman?anggotaId=3", { token: ctx.tokenMhs });
  uji("API-46", r.status === 200 && r.json.data.length >= 1 && r.json.data.every((p) => p.anggotaId === 2), `${r.status}, ${r.json?.data?.length} item semua milik anggota 2 (query anggotaId=3 diabaikan)`);
  r = await req("GET", "/peminjaman/2", { token: ctx.tokenMhs });
  uji("API-47", r.status === 403, ringkas(r));

  // ===== E. Keamanan & Galat =====
  r = await req("GET", `/buku?q=${encodeURIComponent("' OR '1'='1")}`);
  const sesudah = await req("GET", "/buku");
  uji("API-48", r.status === 200 && r.json.data.length === 0 && sesudah.json.meta.total >= 20, `${r.status}, hasil ${r.json?.data?.length} item; tabel utuh (total ${sesudah.json?.meta?.total})`);
  r = await req("POST", "/auth/login", { raw: '{"email": "a@b.c", "password": ' });
  uji("API-49", r.status === 400 && r.json?.success === false && !r.teks.includes("<html"), `${r.status}, ${r.teks.slice(0, 80)}`);
  r = await req("GET", "/tidak-ada");
  uji("API-50", r.status === 404 && r.json?.success === false, `${r.status}, ${r.json?.message}`);
  const jahat = await fetch(BASE + "/buku", { headers: { Origin: "http://evil.example" } });
  const sah = await fetch(BASE + "/buku", { headers: { Origin: "http://localhost:5173" } });
  const pre = await fetch(BASE + "/buku", { method: "OPTIONS", headers: { Origin: "http://localhost:5173", "Access-Control-Request-Method": "POST", "Access-Control-Request-Headers": "authorization,content-type" } });
  uji("API-51", jahat.headers.get("access-control-allow-origin") === null && sah.headers.get("access-control-allow-origin") === "http://localhost:5173" && /authorization/i.test(pre.headers.get("access-control-allow-headers") ?? ""), `origin asing: ACAO=${jahat.headers.get("access-control-allow-origin")}; origin sah: ACAO=${sah.headers.get("access-control-allow-origin")}; preflight izinkan header: ${pre.headers.get("access-control-allow-headers")}`);

  // ===== Uji tambahan (di luar 53 kasus) =====
  r = await req("POST", "/buku", { token: ctx.tokenAdmin, body: { judul: "Buku Stok Satu", penulis: "Uji", isbn: `978-1-${String(Date.now()).slice(-8)}`, kategori: "Uji", stok: 1 } });
  const bid = r.json.data.id;
  const [a, b] = await Promise.all([
    req("POST", "/peminjaman", { token: ctx.tokenAdmin, body: { anggotaId: 4, bukuId: bid } }),
    req("POST", "/peminjaman", { token: ctx.tokenAdmin, body: { anggotaId: 5, bukuId: bid } }),
  ]);
  const kode = [a.status, b.status].sort();
  uji("EX-01 (konkurensi stok)", kode[0] === 201 && kode[1] === 400 && (await stok(bid)) === 0, `dua permintaan bersamaan -> ${a.status} & ${b.status}; stok akhir ${await stok(bid)}`);
  r = await req("GET", "/dashboard/ringkasan", { token: ctx.tokenAdmin });
  uji("EX-02 (dashboard admin)", r.status === 200 && r.json.data.totalBuku >= 20 && Array.isArray(r.json.data.bukuPopuler), `${r.status}, ${JSON.stringify(r.json?.data)}`);
  r = await req("GET", "/dashboard/ringkasan", { token: ctx.tokenMhs });
  uji("EX-03 (dashboard mahasiswa ditolak)", r.status === 403, ringkas(r));
  r = await req("PUT", "/auth/me", { token: ctx.tokenMhs, body: { nama: "Ahmad Fauzi", nim: "1462400101" } });
  uji("EX-04 (ubah profil sendiri)", r.status === 200 && r.json.data.nama === "Ahmad Fauzi", ringkas(r));
  r = await req("GET", "/buku?sort=judul&order=desc&limit=5&page=2");
  uji("EX-05 (sort/pagination)", r.status === 200 && r.json.data.length === 5 && r.json.meta.page === 2, `${r.status}, meta=${JSON.stringify(r.json?.meta)}`);
  r = await req("GET", "/buku?sort=password");
  uji("EX-06 (sort di luar whitelist)", r.status === 400, ringkas(r));
  r = await req("GET", "/buku?q=%25");
  uji("EX-07 (karakter % di pencarian dianggap teks)", r.status === 200 && r.json.data.length === 0, `${r.status}, ${r.json?.data?.length} hasil`);

  r = await req("GET", "/anggota/2", { token: ctx.tokenAdmin });
  const r404 = await req("GET", "/anggota/9999", { token: ctx.tokenAdmin });
  uji("EX-08 (detail anggota)", r.status === 200 && r.json.data.id === 2 && !("password" in r.json.data) && r404.status === 404, `${r.status} tanpa password; id tidak ada -> ${r404.status}`);

  const gagal = hasil.filter((h) => !h.lulus);
  console.log(`\nTOTAL: ${hasil.length} uji, ${hasil.length - gagal.length} lulus, ${gagal.length} gagal`);
  fs.writeFileSync(process.env.HASIL_JSON ?? "/tmp/hasil-uji.json", JSON.stringify(hasil, null, 2));
  process.exit(gagal.length ? 1 : 0);
}

main().catch((e) => { console.error("Skrip uji error:", e); process.exit(2); });

const hasil = [];
const ctx = {};

async function req(metode, path, { token, body, raw, headers = {} } = {}) {
  const h = { ...headers };
  if (token) h.Authorization = `Bearer ${token}`;
  if (body !== undefined || raw !== undefined) h["Content-Type"] = "application/json";
  const r = await fetch(BASE + path, { method: metode, headers: h, body: raw ?? (body !== undefined ? JSON.stringify(body) : undefined) });
  const teks = await r.text();
  let json = null;
  try { json = JSON.parse(teks); } catch {}
  return { status: r.status, json, teks, headers: r.headers };
}

function catat(id, lulus, aktual) {
  hasil.push({ id, lulus, aktual });
  console.log(`${lulus ? "✔" : "✘"} ${id} | ${aktual}`);
}
const uji = (id, kondisi, aktual) => catat(id, !!kondisi, aktual);
const ringkas = (r) => `${r.status} ${r.json?.message ?? (r.json?.success ? "success" : "")}`.trim();

async function main() {
  // ===== A. Sistem & Autentikasi =====
  let r = await req("GET", "/health");
  uji("API-01", r.status === 200 && r.json?.success === true, ringkas(r));

  const emailBaru = `tester${Date.now()}@perpus.test`;
  r = await req("POST", "/auth/register", { body: { nama: "Tester Uji", email: emailBaru, password: "rahasia123", nim: String(Date.now()).slice(-10) } });
  uji("API-02", r.status === 201 && r.json?.data?.role === "mahasiswa" && !("password" in r.json.data) && !r.teks.includes("$2"), `${r.status}, role=${r.json?.data?.role}, tanpa password`);

  const email2 = `tester2_${Date.now()}@perpus.test`;
  r = await req("POST", "/auth/register", { body: { nama: "Coba Admin", email: email2, password: "rahasia123", role: "admin" } });
  uji("API-03", r.status === 201 && r.json?.data?.role === "mahasiswa", `${r.status}, role tersimpan=${r.json?.data?.role}`);

  r = await req("POST", "/auth/register", { body: { nama: "Tester Uji", email: emailBaru.toUpperCase(), password: "rahasia123" } });
  uji("API-04", r.status === 409, ringkas(r));

  r = await req("POST", "/auth/register", { body: { nama: "Budi Santoso", email: "budi.pendek@perpus.test", password: "123" } });
  uji("API-05", r.status === 400 && r.json?.errors?.some((e) => e.field === "password"), `${r.status}, errors=${JSON.stringify(r.json?.errors)}`);

  r = await req("POST", "/auth/login", { body: { email: "admin@perpus.test", password: process.env.ADMIN_PASSWORD } });
  ctx.tokenAdmin = r.json?.data?.token;
  const r6b = await req("POST", "/auth/login", { body: { email: "mahasiswa1@perpus.test", password: "Mahasiswa123" } });
  ctx.tokenMhs = r6b.json?.data?.token;
  uji("API-06", r.status === 200 && ctx.tokenAdmin && r.json.data.anggota?.role === "admin" && !("password" in r.json.data.anggota) && ctx.tokenMhs, `${r.status}, token ada, anggota.role=${r.json?.data?.anggota?.role}`);

  const salah = await req("POST", "/auth/login", { body: { email: "admin@perpus.test", password: "salahsalah" } });
  uji("API-07", salah.status === 401, ringkas(salah));
  const takAda = await req("POST", "/auth/login", { body: { email: "tidakada@perpus.test", password: "salahsalah" } });
  uji("API-08", takAda.status === 401 && takAda.json.message === salah.json.message, `${ringkas(takAda)} (pesan identik dengan API-07: ${takAda.json?.message === salah.json?.message})`);

  r = await req("GET", "/auth/me", { token: ctx.tokenAdmin });
  uji("API-09", r.status === 200 && r.json?.data?.email === "admin@perpus.test", `${r.status}, email=${r.json?.data?.email}`);
  r = await req("GET", "/auth/me");
  uji("API-10", r.status === 401, ringkas(r));
  const rusak = await req("GET", "/auth/me", { token: "abc.def.ghi" });
  const kedaluwarsa = jwt.sign({ sub: "1", role: "admin" }, SECRET, { expiresIn: -10 });
  const kdl = await req("GET", "/auth/me", { token: kedaluwarsa });
  uji("API-11", rusak.status === 401 && kdl.status === 401, `token rusak: ${ringkas(rusak)}; kedaluwarsa: ${ringkas(kdl)}`);

  // ===== B. Buku =====
  r = await req("GET", "/buku");
  uji("API-12", r.status === 200 && Array.isArray(r.json?.data) && r.json.data.length > 0 && r.json.meta?.total >= 20, `${r.status}, ${r.json?.data?.length} item, total=${r.json?.meta?.total}`);
  r = await req("GET", "/buku?q=rest");
  uji("API-13", r.status === 200 && r.json.data.length >= 1 && r.json.data.every((b) => /rest/i.test(`${b.judul} ${b.penulis} ${b.isbn}`)), `${r.status}, ${r.json?.data?.length} cocok: ${r.json?.data?.map((b) => b.judul).join("; ")}`);
  r = await req("GET", "/buku?kategori=Jaringan");
  uji("API-14", r.status === 200 && r.json.data.length === 3 && r.json.data.every((b) => b.kategori === "Jaringan"), `${r.status}, ${r.json?.data?.length} buku kategori Jaringan`);
  r = await req("GET", "/buku/1");
  uji("API-15", r.status === 200 && r.json?.data?.id === 1, `${r.status}, judul=${r.json?.data?.judul}`);
  r = await req("GET", "/buku/9999");
  uji("API-16", r.status === 404, ringkas(r));
  r = await req("GET", "/buku/abc");
  uji("API-17", r.status === 400 && r.json?.errors, `${r.status}, ${JSON.stringify(r.json?.errors)}`);

  const isbnBaru = `978-0-${String(Date.now()).slice(-8)}`;
  r = await req("POST", "/buku", { token: ctx.tokenAdmin, body: { judul: "Buku Uji API", penulis: "Penguji", isbn: isbnBaru, kategori: "Uji", stok: 2 } });
  ctx.bukuId = r.json?.data?.id;
  uji("API-18", r.status === 201 && ctx.bukuId, `${r.status}, id=${ctx.bukuId}`);
  r = await req("POST", "/buku", { token: ctx.tokenAdmin, body: {} });
  uji("API-19", r.status === 400 && r.json?.errors?.length >= 3, `${r.status}, errors=${JSON.stringify(r.json?.errors)}`);
  r = await req("POST", "/buku", { token: ctx.tokenAdmin, body: { judul: "X", penulis: "Y", isbn: "978-neg", stok: -5 } });
  uji("API-20", r.status === 400 && r.json?.errors?.some((e) => e.field === "stok"), `${r.status}, ${JSON.stringify(r.json?.errors)}`);
  r = await req("POST", "/buku", { token: ctx.tokenAdmin, body: { judul: "Dup", penulis: "Y", isbn: isbnBaru, stok: 1 } });
  uji("API-21", r.status === 409 && /ISBN/.test(r.json?.message), ringkas(r));
  r = await req("POST", "/buku", { token: ctx.tokenMhs, body: { judul: "Dup", penulis: "Y", isbn: "978-x-1", stok: 1 } });
  uji("API-22", r.status === 403, ringkas(r));
  r = await req("POST", "/buku", { body: { judul: "Dup", penulis: "Y", isbn: "978-x-2", stok: 1 } });
  uji("API-23", r.status === 401, ringkas(r));
  r = await req("PUT", `/buku/${ctx.bukuId}`, { token: ctx.tokenAdmin, body: { judul: "Buku Uji API (Revisi)", penulis: "Penguji", isbn: isbnBaru, kategori: "Uji", stok: 4 } });
  uji("API-24", r.status === 200 && r.json?.data?.judul === "Buku Uji API (Revisi)" && r.json.data.stok === 4, `${r.status}, judul=${r.json?.data?.judul}, stok=${r.json?.data?.stok}`);
  r = await req("PUT", "/buku/9999", { token: ctx.tokenAdmin, body: { judul: "X", penulis: "Y", isbn: "978-x-3", stok: 1 } });
  uji("API-25", r.status === 404, ringkas(r));
  r = await req("DELETE", `/buku/${ctx.bukuId}`, { token: ctx.tokenAdmin });
  const cekHapus = await req("GET", `/buku/${ctx.bukuId}`);
  uji("API-26", r.status === 200 && r.json?.success === true && cekHapus.status === 404, `${ringkas(r)}; GET sesudahnya ${cekHapus.status}`);
  r = await req("DELETE", "/buku/1", { token: ctx.tokenAdmin });
  uji("API-27", r.status === 409, ringkas(r));
  r = await req("DELETE", "/buku/2", { token: ctx.tokenMhs });
  uji("API-28", r.status === 403, ringkas(r));

  // ===== C. Anggota =====
  r = await req("GET", "/anggota", { token: ctx.tokenAdmin });
  uji("API-29", r.status === 200 && r.json.data.length >= 6 && !/password|\$2[aby]\$/.test(r.teks), `${r.status}, ${r.json?.data?.length} anggota, tanpa field password`);
  r = await req("GET", "/anggota", { token: ctx.tokenMhs });
  uji("API-30", r.status === 403, ringkas(r));
  r = await req("POST", "/anggota", { token: ctx.tokenAdmin, body: { nama: "Anggota Baru Uji", email: `baru${Date.now()}@perpus.test`, password: "rahasia123", nim: null } });
  ctx.anggotaId = r.json?.data?.id;
  uji("API-31", r.status === 201 && ctx.anggotaId && r.json.data.role === "mahasiswa" && !("password" in r.json.data), `${r.status}, id=${ctx.anggotaId}`);
  r = await req("PUT", `/anggota/${ctx.anggotaId}`, { token: ctx.tokenAdmin, body: { nama: "Anggota Uji Diubah", email: r.json?.data?.email, nim: "1462400999", role: "mahasiswa" } });
  uji("API-32", r.status === 200 && r.json?.data?.nama === "Anggota Uji Diubah" && r.json.data.nim === "1462400999", `${r.status}, nama=${r.json?.data?.nama}`);
  r = await req("DELETE", "/anggota/2", { token: ctx.tokenAdmin });
  uji("API-33", r.status === 409, ringkas(r));
  r = await req("DELETE", `/anggota/${ctx.anggotaId}`, { token: ctx.tokenAdmin });
  uji("API-34", r.status === 200 && r.json?.success === true, ringkas(r));

  // ===== D. Peminjaman & Stok =====
  const stok = async (id) => (await req("GET", `/buku/${id}`)).json.data.stok;
  const s3 = await stok(3);
  r = await req("POST", "/peminjaman", { token: ctx.tokenAdmin, body: { anggotaId: 6, bukuId: 3 } });
  ctx.pinjamId = r.json?.data?.id;
  const s3b = await stok(3);
  const jt = r.json?.data?.tanggalJatuhTempo, tp = r.json?.data?.tanggalPinjam;
  const selisih = (new Date(jt) - new Date(tp)) / 86400000;
  uji("API-35", r.status === 201 && s3b === s3 - 1 && selisih === 7 && r.json.data.status === "dipinjam", `${r.status}, stok ${s3} -> ${s3b}, jatuh tempo = pinjam + ${selisih} hari`);
  r = await req("POST", "/peminjaman", { token: ctx.tokenAdmin, body: { anggotaId: 9999, bukuId: 3 } });
  uji("API-36", r.status === 404, ringkas(r));
  r = await req("POST", "/peminjaman", { token: ctx.tokenAdmin, body: { anggotaId: 6, bukuId: 9999 } });
  uji("API-37", r.status === 404, ringkas(r));
  const s9 = await stok(9);
  r = await req("POST", "/peminjaman", { token: ctx.tokenAdmin, body: { anggotaId: 3, bukuId: 9 } });
  uji("API-38", r.status === 400 && s9 === 0 && (await stok(9)) === 0, `${ringkas(r)}; stok tetap ${await stok(9)}`);
  // API-40 lebih dulu: anggota 5 (mahasiswa3? id 5 = mahasiswa4) masih memegang buku 13 (terlambat)
  r = await req("POST", "/peminjaman", { token: ctx.tokenAdmin, body: { anggotaId: 5, bukuId: 13 } });
  uji("API-40", r.status === 400 && /sama/i.test(r.json?.message), ringkas(r));
  // API-39: anggota 6 sudah 1 aktif (buku 3); tambah 2 lagi lalu coba ke-4
  const p2 = await req("POST", "/peminjaman", { token: ctx.tokenAdmin, body: { anggotaId: 6, bukuId: 4 } });
  const p3 = await req("POST", "/peminjaman", { token: ctx.tokenAdmin, body: { anggotaId: 6, bukuId: 7 } });
  const s8 = await stok(8);
  r = await req("POST", "/peminjaman", { token: ctx.tokenAdmin, body: { anggotaId: 6, bukuId: 8 } });
  uji("API-39", p2.status === 201 && p3.status === 201 && r.status === 400 && /batas|maksimal/i.test(r.json?.message) && (await stok(8)) === s8, `pinjaman ke-2: ${p2.status}, ke-3: ${p3.status}, ke-4: ${ringkas(r)}; stok buku 8 tetap ${s8}`);
  r = await req("POST", "/peminjaman", { token: ctx.tokenMhs, body: { anggotaId: 2, bukuId: 5 } });
  uji("API-41", r.status === 403, ringkas(r));

  r = await req("PUT", `/peminjaman/${ctx.pinjamId}`, { token: ctx.tokenAdmin, body: {} });
  const s3c = await stok(3);
  uji("API-42", r.status === 200 && r.json?.data?.status === "dikembalikan" && r.json.data.tanggalKembali && s3c === s3, `${r.status}, status=${r.json?.data?.status}, stok ${s3b} -> ${s3c}`);
  r = await req("PUT", `/peminjaman/${ctx.pinjamId}`, { token: ctx.tokenAdmin, body: {} });
  const s3d = await stok(3);
  uji("API-43", r.status === 400 && /sudah dikembalikan/i.test(r.json?.message) && s3d === s3c, `${ringkas(r)}; stok tetap ${s3d}`);

  const lama = await req("GET", "/peminjaman/5", { token: ctx.tokenAdmin });
  const jtLama = lama.json.data.tanggalJatuhTempo;
  const kembaliTgl = new Date(new Date(jtLama).getTime() + 3 * 86400000).toISOString().slice(0, 10);
  r = await req("PUT", "/peminjaman/5", { token: ctx.tokenAdmin, body: { tanggalKembali: kembaliTgl } });
  uji("API-44", lama.json.data.terlambat === true && lama.json.data.dendaBerjalan > 0 && r.status === 200 && r.json.data.denda === 3000, `sebelum: terlambat=${lama.json.data.terlambat}, dendaBerjalan=${lama.json.data.dendaBerjalan}; jatuh tempo ${jtLama}, kembali ${kembaliTgl} -> denda ${r.json?.data?.denda}`);

  r = await req("GET", "/peminjaman", { token: ctx.tokenAdmin });
  uji("API-45", r.status === 200 && r.json.data.length >= 5 && r.json.data[0].anggota?.nama && r.json.data[0].buku?.judul && "terlambat" in r.json.data[0], `${r.status}, ${r.json?.data?.length} peminjaman, relasi & penanda terlambat ada`);
  r = await req("GET", "/peminjaman?anggotaId=3", { token: ctx.tokenMhs });
  uji("API-46", r.status === 200 && r.json.data.length >= 1 && r.json.data.every((p) => p.anggotaId === 2), `${r.status}, ${r.json?.data?.length} item semua milik anggota 2 (query anggotaId=3 diabaikan)`);
  r = await req("GET", "/peminjaman/2", { token: ctx.tokenMhs });
  uji("API-47", r.status === 403, ringkas(r));

  // ===== E. Keamanan & Galat =====
  r = await req("GET", `/buku?q=${encodeURIComponent("' OR '1'='1")}`);
  const sesudah = await req("GET", "/buku");
  uji("API-48", r.status === 200 && r.json.data.length === 0 && sesudah.json.meta.total >= 20, `${r.status}, hasil ${r.json?.data?.length} item; tabel utuh (total ${sesudah.json?.meta?.total})`);
  r = await req("POST", "/auth/login", { raw: '{"email": "a@b.c", "password": ' });
  uji("API-49", r.status === 400 && r.json?.success === false && !r.teks.includes("<html"), `${r.status}, ${r.teks.slice(0, 80)}`);
  r = await req("GET", "/tidak-ada");
  uji("API-50", r.status === 404 && r.json?.success === false, `${r.status}, ${r.json?.message}`);
  const jahat = await fetch(BASE + "/buku", { headers: { Origin: "http://evil.example" } });
  const sah = await fetch(BASE + "/buku", { headers: { Origin: "http://localhost:5173" } });
  const pre = await fetch(BASE + "/buku", { method: "OPTIONS", headers: { Origin: "http://localhost:5173", "Access-Control-Request-Method": "POST", "Access-Control-Request-Headers": "authorization,content-type" } });
  uji("API-51", jahat.headers.get("access-control-allow-origin") === null && sah.headers.get("access-control-allow-origin") === "http://localhost:5173" && /authorization/i.test(pre.headers.get("access-control-allow-headers") ?? ""), `origin asing: ACAO=${jahat.headers.get("access-control-allow-origin")}; origin sah: ACAO=${sah.headers.get("access-control-allow-origin")}; preflight izinkan header: ${pre.headers.get("access-control-allow-headers")}`);

  // ===== Uji tambahan (di luar 53 kasus) =====
  r = await req("POST", "/buku", { token: ctx.tokenAdmin, body: { judul: "Buku Stok Satu", penulis: "Uji", isbn: `978-1-${String(Date.now()).slice(-8)}`, kategori: "Uji", stok: 1 } });
  const bid = r.json.data.id;
  const [a, b] = await Promise.all([
    req("POST", "/peminjaman", { token: ctx.tokenAdmin, body: { anggotaId: 4, bukuId: bid } }),
    req("POST", "/peminjaman", { token: ctx.tokenAdmin, body: { anggotaId: 5, bukuId: bid } }),
  ]);
  const kode = [a.status, b.status].sort();
  uji("EX-01 (konkurensi stok)", kode[0] === 201 && kode[1] === 400 && (await stok(bid)) === 0, `dua permintaan bersamaan -> ${a.status} & ${b.status}; stok akhir ${await stok(bid)}`);
  r = await req("GET", "/dashboard/ringkasan", { token: ctx.tokenAdmin });
  uji("EX-02 (dashboard admin)", r.status === 200 && r.json.data.totalBuku >= 20 && Array.isArray(r.json.data.bukuPopuler), `${r.status}, ${JSON.stringify(r.json?.data)}`);
  r = await req("GET", "/dashboard/ringkasan", { token: ctx.tokenMhs });
  uji("EX-03 (dashboard mahasiswa ditolak)", r.status === 403, ringkas(r));
  r = await req("PUT", "/auth/me", { token: ctx.tokenMhs, body: { nama: "Ahmad Fauzi", nim: "1462400101" } });
  uji("EX-04 (ubah profil sendiri)", r.status === 200 && r.json.data.nama === "Ahmad Fauzi", ringkas(r));
  r = await req("GET", "/buku?sort=judul&order=desc&limit=5&page=2");
  uji("EX-05 (sort/pagination)", r.status === 200 && r.json.data.length === 5 && r.json.meta.page === 2, `${r.status}, meta=${JSON.stringify(r.json?.meta)}`);
  r = await req("GET", "/buku?sort=password");
  uji("EX-06 (sort di luar whitelist)", r.status === 400, ringkas(r));
  r = await req("GET", "/buku?q=%25");
  uji("EX-07 (karakter % di pencarian dianggap teks)", r.status === 200 && r.json.data.length === 0, `${r.status}, ${r.json?.data?.length} hasil`);

  r = await req("GET", "/anggota/2", { token: ctx.tokenAdmin });
  const r404 = await req("GET", "/anggota/9999", { token: ctx.tokenAdmin });
  uji("EX-08 (detail anggota)", r.status === 200 && r.json.data.id === 2 && !("password" in r.json.data) && r404.status === 404, `${r.status} tanpa password; id tidak ada -> ${r404.status}`);

  const gagal = hasil.filter((h) => !h.lulus);
  console.log(`\nTOTAL: ${hasil.length} uji, ${hasil.length - gagal.length} lulus, ${gagal.length} gagal`);
  fs.writeFileSync(process.env.HASIL_JSON ?? "/tmp/hasil-uji.json", JSON.stringify(hasil, null, 2));
  process.exit(gagal.length ? 1 : 0);
}

main().catch((e) => { console.error("Skrip uji error:", e); process.exit(2); });

// Uji API end-to-end (memanggil server sungguhan). Jalankan setelah `npm run seed` dan server hidup.
// Pakai: node scripts/uji-api.mjs   (BASE_URL default http://localhost:3000/api)
import jwt from "jsonwebtoken";
import fs from "node:fs";

const BASE = process.env.BASE_URL ?? "http://localhost:3000/api";
const SECRET = process.env.JWT_SECRET;
const hasil = [];
const ctx = {};

async function req(metode, path, { token, body, raw, headers = {} } = {}) {
  const h = { ...headers };
  if (token) h.Authorization = `Bearer ${token}`;
  if (body !== undefined || raw !== undefined) h["Content-Type"] = "application/json";
  const r = await fetch(BASE + path, { method: metode, headers: h, body: raw ?? (body !== undefined ? JSON.stringify(body) : undefined) });
  const teks = await r.text();
  let json = null;
  try { json = JSON.parse(teks); } catch {}
  return { status: r.status, json, teks, headers: r.headers };
}

function catat(id, lulus, aktual) {
  hasil.push({ id, lulus, aktual });
  console.log(`${lulus ? "✔" : "✘"} ${id} | ${aktual}`);
}
const uji = (id, kondisi, aktual) => catat(id, !!kondisi, aktual);
const ringkas = (r) => `${r.status} ${r.json?.message ?? (r.json?.success ? "success" : "")}`.trim();

async function main() {
  // ===== A. Sistem & Autentikasi =====
  let r = await req("GET", "/health");
  uji("API-01", r.status === 200 && r.json?.success === true, ringkas(r));

  const emailBaru = `tester${Date.now()}@perpus.test`;
  r = await req("POST", "/auth/register", { body: { nama: "Tester Uji", email: emailBaru, password: "rahasia123", nim: String(Date.now()).slice(-10) } });
  uji("API-02", r.status === 201 && r.json?.data?.role === "mahasiswa" && !("password" in r.json.data) && !r.teks.includes("$2"), `${r.status}, role=${r.json?.data?.role}, tanpa password`);

  const email2 = `tester2_${Date.now()}@perpus.test`;
  r = await req("POST", "/auth/register", { body: { nama: "Coba Admin", email: email2, password: "rahasia123", role: "admin" } });
  uji("API-03", r.status === 201 && r.json?.data?.role === "mahasiswa", `${r.status}, role tersimpan=${r.json?.data?.role}`);

  r = await req("POST", "/auth/register", { body: { nama: "Tester Uji", email: emailBaru.toUpperCase(), password: "rahasia123" } });
  uji("API-04", r.status === 409, ringkas(r));

  r = await req("POST", "/auth/register", { body: { nama: "Budi Santoso", email: "budi.pendek@perpus.test", password: "123" } });
  uji("API-05", r.status === 400 && r.json?.errors?.some((e) => e.field === "password"), `${r.status}, errors=${JSON.stringify(r.json?.errors)}`);

  r = await req("POST", "/auth/login", { body: { email: "admin@perpus.test", password: process.env.ADMIN_PASSWORD } });
  ctx.tokenAdmin = r.json?.data?.token;
  const r6b = await req("POST", "/auth/login", { body: { email: "mahasiswa1@perpus.test", password: "Mahasiswa123" } });
  ctx.tokenMhs = r6b.json?.data?.token;
  uji("API-06", r.status === 200 && ctx.tokenAdmin && r.json.data.anggota?.role === "admin" && !("password" in r.json.data.anggota) && ctx.tokenMhs, `${r.status}, token ada, anggota.role=${r.json?.data?.anggota?.role}`);

  const salah = await req("POST", "/auth/login", { body: { email: "admin@perpus.test", password: "salahsalah" } });
  uji("API-07", salah.status === 401, ringkas(salah));
  const takAda = await req("POST", "/auth/login", { body: { email: "tidakada@perpus.test", password: "salahsalah" } });
  uji("API-08", takAda.status === 401 && takAda.json.message === salah.json.message, `${ringkas(takAda)} (pesan identik dengan API-07: ${takAda.json?.message === salah.json?.message})`);

  r = await req("GET", "/auth/me", { token: ctx.tokenAdmin });
  uji("API-09", r.status === 200 && r.json?.data?.email === "admin@perpus.test", `${r.status}, email=${r.json?.data?.email}`);
  r = await req("GET", "/auth/me");
  uji("API-10", r.status === 401, ringkas(r));
  const rusak = await req("GET", "/auth/me", { token: "abc.def.ghi" });
  const kedaluwarsa = jwt.sign({ sub: "1", role: "admin" }, SECRET, { expiresIn: -10 });
  const kdl = await req("GET", "/auth/me", { token: kedaluwarsa });
  uji("API-11", rusak.status === 401 && kdl.status === 401, `token rusak: ${ringkas(rusak)}; kedaluwarsa: ${ringkas(kdl)}`);

  // ===== B. Buku =====
  r = await req("GET", "/buku");
  uji("API-12", r.status === 200 && Array.isArray(r.json?.data) && r.json.data.length > 0 && r.json.meta?.total >= 20, `${r.status}, ${r.json?.data?.length} item, total=${r.json?.meta?.total}`);
  r = await req("GET", "/buku?q=rest");
  uji("API-13", r.status === 200 && r.json.data.length >= 1 && r.json.data.every((b) => /rest/i.test(`${b.judul} ${b.penulis} ${b.isbn}`)), `${r.status}, ${r.json?.data?.length} cocok: ${r.json?.data?.map((b) => b.judul).join("; ")}`);
  r = await req("GET", "/buku?kategori=Jaringan");
  uji("API-14", r.status === 200 && r.json.data.length === 3 && r.json.data.every((b) => b.kategori === "Jaringan"), `${r.status}, ${r.json?.data?.length} buku kategori Jaringan`);
  r = await req("GET", "/buku/1");
  uji("API-15", r.status === 200 && r.json?.data?.id === 1, `${r.status}, judul=${r.json?.data?.judul}`);
  r = await req("GET", "/buku/9999");
  uji("API-16", r.status === 404, ringkas(r));
  r = await req("GET", "/buku/abc");
  uji("API-17", r.status === 400 && r.json?.errors, `${r.status}, ${JSON.stringify(r.json?.errors)}`);

  const isbnBaru = `978-0-${String(Date.now()).slice(-8)}`;
  r = await req("POST", "/buku", { token: ctx.tokenAdmin, body: { judul: "Buku Uji API", penulis: "Penguji", isbn: isbnBaru, kategori: "Uji", stok: 2 } });
  ctx.bukuId = r.json?.data?.id;
  uji("API-18", r.status === 201 && ctx.bukuId, `${r.status}, id=${ctx.bukuId}`);
  r = await req("POST", "/buku", { token: ctx.tokenAdmin, body: {} });
  uji("API-19", r.status === 400 && r.json?.errors?.length >= 3, `${r.status}, errors=${JSON.stringify(r.json?.errors)}`);
  r = await req("POST", "/buku", { token: ctx.tokenAdmin, body: { judul: "X", penulis: "Y", isbn: "978-neg", stok: -5 } });
  uji("API-20", r.status === 400 && r.json?.errors?.some((e) => e.field === "stok"), `${r.status}, ${JSON.stringify(r.json?.errors)}`);
  r = await req("POST", "/buku", { token: ctx.tokenAdmin, body: { judul: "Dup", penulis: "Y", isbn: isbnBaru, stok: 1 } });
  uji("API-21", r.status === 409 && /ISBN/.test(r.json?.message), ringkas(r));
  r = await req("POST", "/buku", { token: ctx.tokenMhs, body: { judul: "Dup", penulis: "Y", isbn: "978-x-1", stok: 1 } });
  uji("API-22", r.status === 403, ringkas(r));
  r = await req("POST", "/buku", { body: { judul: "Dup", penulis: "Y", isbn: "978-x-2", stok: 1 } });
  uji("API-23", r.status === 401, ringkas(r));
  r = await req("PUT", `/buku/${ctx.bukuId}`, { token: ctx.tokenAdmin, body: { judul: "Buku Uji API (Revisi)", penulis: "Penguji", isbn: isbnBaru, kategori: "Uji", stok: 4 } });
  uji("API-24", r.status === 200 && r.json?.data?.judul === "Buku Uji API (Revisi)" && r.json.data.stok === 4, `${r.status}, judul=${r.json?.data?.judul}, stok=${r.json?.data?.stok}`);
  r = await req("PUT", "/buku/9999", { token: ctx.tokenAdmin, body: { judul: "X", penulis: "Y", isbn: "978-x-3", stok: 1 } });
  uji("API-25", r.status === 404, ringkas(r));
  r = await req("DELETE", `/buku/${ctx.bukuId}`, { token: ctx.tokenAdmin });
  const cekHapus = await req("GET", `/buku/${ctx.bukuId}`);
  uji("API-26", r.status === 200 && r.json?.success === true && cekHapus.status === 404, `${ringkas(r)}; GET sesudahnya ${cekHapus.status}`);
  r = await req("DELETE", "/buku/1", { token: ctx.tokenAdmin });
  uji("API-27", r.status === 409, ringkas(r));
  r = await req("DELETE", "/buku/2", { token: ctx.tokenMhs });
  uji("API-28", r.status === 403, ringkas(r));

  // ===== C. Anggota =====
  r = await req("GET", "/anggota", { token: ctx.tokenAdmin });
  uji("API-29", r.status === 200 && r.json.data.length >= 6 && !/password|\$2[aby]\$/.test(r.teks), `${r.status}, ${r.json?.data?.length} anggota, tanpa field password`);
  r = await req("GET", "/anggota", { token: ctx.tokenMhs });
  uji("API-30", r.status === 403, ringkas(r));
  r = await req("POST", "/anggota", { token: ctx.tokenAdmin, body: { nama: "Anggota Baru Uji", email: `baru${Date.now()}@perpus.test`, password: "rahasia123", nim: null } });
  ctx.anggotaId = r.json?.data?.id;
  uji("API-31", r.status === 201 && ctx.anggotaId && r.json.data.role === "mahasiswa" && !("password" in r.json.data), `${r.status}, id=${ctx.anggotaId}`);
  r = await req("PUT", `/anggota/${ctx.anggotaId}`, { token: ctx.tokenAdmin, body: { nama: "Anggota Uji Diubah", email: r.json?.data?.email, nim: "1462400999", role: "mahasiswa" } });
  uji("API-32", r.status === 200 && r.json?.data?.nama === "Anggota Uji Diubah" && r.json.data.nim === "1462400999", `${r.status}, nama=${r.json?.data?.nama}`);
  r = await req("DELETE", "/anggota/2", { token: ctx.tokenAdmin });
  uji("API-33", r.status === 409, ringkas(r));
  r = await req("DELETE", `/anggota/${ctx.anggotaId}`, { token: ctx.tokenAdmin });
  uji("API-34", r.status === 200 && r.json?.success === true, ringkas(r));

  // ===== D. Peminjaman & Stok =====
  const stok = async (id) => (await req("GET", `/buku/${id}`)).json.data.stok;
  const s3 = await stok(3);
  r = await req("POST", "/peminjaman", { token: ctx.tokenAdmin, body: { anggotaId: 6, bukuId: 3 } });
  ctx.pinjamId = r.json?.data?.id;
  const s3b = await stok(3);
  const jt = r.json?.data?.tanggalJatuhTempo, tp = r.json?.data?.tanggalPinjam;
  const selisih = (new Date(jt) - new Date(tp)) / 86400000;
  uji("API-35", r.status === 201 && s3b === s3 - 1 && selisih === 7 && r.json.data.status === "dipinjam", `${r.status}, stok ${s3} -> ${s3b}, jatuh tempo = pinjam + ${selisih} hari`);
  r = await req("POST", "/peminjaman", { token: ctx.tokenAdmin, body: { anggotaId: 9999, bukuId: 3 } });
  uji("API-36", r.status === 404, ringkas(r));
  r = await req("POST", "/peminjaman", { token: ctx.tokenAdmin, body: { anggotaId: 6, bukuId: 9999 } });
  uji("API-37", r.status === 404, ringkas(r));
  const s9 = await stok(9);
  r = await req("POST", "/peminjaman", { token: ctx.tokenAdmin, body: { anggotaId: 3, bukuId: 9 } });
  uji("API-38", r.status === 400 && s9 === 0 && (await stok(9)) === 0, `${ringkas(r)}; stok tetap ${await stok(9)}`);
  // API-40 lebih dulu: anggota 5 (mahasiswa3? id 5 = mahasiswa4) masih memegang buku 13 (terlambat)
  r = await req("POST", "/peminjaman", { token: ctx.tokenAdmin, body: { anggotaId: 5, bukuId: 13 } });
  uji("API-40", r.status === 400 && /sama/i.test(r.json?.message), ringkas(r));
  // API-39: anggota 6 sudah 1 aktif (buku 3); tambah 2 lagi lalu coba ke-4
  const p2 = await req("POST", "/peminjaman", { token: ctx.tokenAdmin, body: { anggotaId: 6, bukuId: 4 } });
  const p3 = await req("POST", "/peminjaman", { token: ctx.tokenAdmin, body: { anggotaId: 6, bukuId: 7 } });
  const s8 = await stok(8);
  r = await req("POST", "/peminjaman", { token: ctx.tokenAdmin, body: { anggotaId: 6, bukuId: 8 } });
  uji("API-39", p2.status === 201 && p3.status === 201 && r.status === 400 && /batas|maksimal/i.test(r.json?.message) && (await stok(8)) === s8, `pinjaman ke-2: ${p2.status}, ke-3: ${p3.status}, ke-4: ${ringkas(r)}; stok buku 8 tetap ${s8}`);
  r = await req("POST", "/peminjaman", { token: ctx.tokenMhs, body: { anggotaId: 2, bukuId: 5 } });
  uji("API-41", r.status === 403, ringkas(r));

  r = await req("PUT", `/peminjaman/${ctx.pinjamId}`, { token: ctx.tokenAdmin, body: {} });
  const s3c = await stok(3);
  uji("API-42", r.status === 200 && r.json?.data?.status === "dikembalikan" && r.json.data.tanggalKembali && s3c === s3, `${r.status}, status=${r.json?.data?.status}, stok ${s3b} -> ${s3c}`);
  r = await req("PUT", `/peminjaman/${ctx.pinjamId}`, { token: ctx.tokenAdmin, body: {} });
  const s3d = await stok(3);
  uji("API-43", r.status === 400 && /sudah dikembalikan/i.test(r.json?.message) && s3d === s3c, `${ringkas(r)}; stok tetap ${s3d}`);

  const lama = await req("GET", "/peminjaman/5", { token: ctx.tokenAdmin });
  const jtLama = lama.json.data.tanggalJatuhTempo;
  const kembaliTgl = new Date(new Date(jtLama).getTime() + 3 * 86400000).toISOString().slice(0, 10);
  r = await req("PUT", "/peminjaman/5", { token: ctx.tokenAdmin, body: { tanggalKembali: kembaliTgl } });
  uji("API-44", lama.json.data.terlambat === true && lama.json.data.dendaBerjalan > 0 && r.status === 200 && r.json.data.denda === 3000, `sebelum: terlambat=${lama.json.data.terlambat}, dendaBerjalan=${lama.json.data.dendaBerjalan}; jatuh tempo ${jtLama}, kembali ${kembaliTgl} -> denda ${r.json?.data?.denda}`);

  r = await req("GET", "/peminjaman", { token: ctx.tokenAdmin });
  uji("API-45", r.status === 200 && r.json.data.length >= 5 && r.json.data[0].anggota?.nama && r.json.data[0].buku?.judul && "terlambat" in r.json.data[0], `${r.status}, ${r.json?.data?.length} peminjaman, relasi & penanda terlambat ada`);
  r = await req("GET", "/peminjaman?anggotaId=3", { token: ctx.tokenMhs });
  uji("API-46", r.status === 200 && r.json.data.length >= 1 && r.json.data.every((p) => p.anggotaId === 2), `${r.status}, ${r.json?.data?.length} item semua milik anggota 2 (query anggotaId=3 diabaikan)`);
  r = await req("GET", "/peminjaman/2", { token: ctx.tokenMhs });
  uji("API-47", r.status === 403, ringkas(r));

  // ===== E. Keamanan & Galat =====
  r = await req("GET", `/buku?q=${encodeURIComponent("' OR '1'='1")}`);
  const sesudah = await req("GET", "/buku");
  uji("API-48", r.status === 200 && r.json.data.length === 0 && sesudah.json.meta.total >= 20, `${r.status}, hasil ${r.json?.data?.length} item; tabel utuh (total ${sesudah.json?.meta?.total})`);
  r = await req("POST", "/auth/login", { raw: '{"email": "a@b.c", "password": ' });
  uji("API-49", r.status === 400 && r.json?.success === false && !r.teks.includes("<html"), `${r.status}, ${r.teks.slice(0, 80)}`);
  r = await req("GET", "/tidak-ada");
  uji("API-50", r.status === 404 && r.json?.success === false, `${r.status}, ${r.json?.message}`);
  const jahat = await fetch(BASE + "/buku", { headers: { Origin: "http://evil.example" } });
  const sah = await fetch(BASE + "/buku", { headers: { Origin: "http://localhost:5173" } });
  const pre = await fetch(BASE + "/buku", { method: "OPTIONS", headers: { Origin: "http://localhost:5173", "Access-Control-Request-Method": "POST", "Access-Control-Request-Headers": "authorization,content-type" } });
  uji("API-51", jahat.headers.get("access-control-allow-origin") === null && sah.headers.get("access-control-allow-origin") === "http://localhost:5173" && /authorization/i.test(pre.headers.get("access-control-allow-headers") ?? ""), `origin asing: ACAO=${jahat.headers.get("access-control-allow-origin")}; origin sah: ACAO=${sah.headers.get("access-control-allow-origin")}; preflight izinkan header: ${pre.headers.get("access-control-allow-headers")}`);

  // ===== Uji tambahan (di luar 53 kasus) =====
  r = await req("POST", "/buku", { token: ctx.tokenAdmin, body: { judul: "Buku Stok Satu", penulis: "Uji", isbn: `978-1-${String(Date.now()).slice(-8)}`, kategori: "Uji", stok: 1 } });
  const bid = r.json.data.id;
  const [a, b] = await Promise.all([
    req("POST", "/peminjaman", { token: ctx.tokenAdmin, body: { anggotaId: 4, bukuId: bid } }),
    req("POST", "/peminjaman", { token: ctx.tokenAdmin, body: { anggotaId: 5, bukuId: bid } }),
  ]);
  const kode = [a.status, b.status].sort();
  uji("EX-01 (konkurensi stok)", kode[0] === 201 && kode[1] === 400 && (await stok(bid)) === 0, `dua permintaan bersamaan -> ${a.status} & ${b.status}; stok akhir ${await stok(bid)}`);
  r = await req("GET", "/dashboard/ringkasan", { token: ctx.tokenAdmin });
  uji("EX-02 (dashboard admin)", r.status === 200 && r.json.data.totalBuku >= 20 && Array.isArray(r.json.data.bukuPopuler), `${r.status}, ${JSON.stringify(r.json?.data)}`);
  r = await req("GET", "/dashboard/ringkasan", { token: ctx.tokenMhs });
  uji("EX-03 (dashboard mahasiswa ditolak)", r.status === 403, ringkas(r));
  r = await req("PUT", "/auth/me", { token: ctx.tokenMhs, body: { nama: "Ahmad Fauzi", nim: "1462400101" } });
  uji("EX-04 (ubah profil sendiri)", r.status === 200 && r.json.data.nama === "Ahmad Fauzi", ringkas(r));
  r = await req("GET", "/buku?sort=judul&order=desc&limit=5&page=2");
  uji("EX-05 (sort/pagination)", r.status === 200 && r.json.data.length === 5 && r.json.meta.page === 2, `${r.status}, meta=${JSON.stringify(r.json?.meta)}`);
  r = await req("GET", "/buku?sort=password");
  uji("EX-06 (sort di luar whitelist)", r.status === 400, ringkas(r));
  r = await req("GET", "/buku?q=%25");
  uji("EX-07 (karakter % di pencarian dianggap teks)", r.status === 200 && r.json.data.length === 0, `${r.status}, ${r.json?.data?.length} hasil`);

  r = await req("GET", "/anggota/2", { token: ctx.tokenAdmin });
  const r404 = await req("GET", "/anggota/9999", { token: ctx.tokenAdmin });
  uji("EX-08 (detail anggota)", r.status === 200 && r.json.data.id === 2 && !("password" in r.json.data) && r404.status === 404, `${r.status} tanpa password; id tidak ada -> ${r404.status}`);

  const gagal = hasil.filter((h) => !h.lulus);
  console.log(`\nTOTAL: ${hasil.length} uji, ${hasil.length - gagal.length} lulus, ${gagal.length} gagal`);
  fs.writeFileSync(process.env.HASIL_JSON ?? "/tmp/hasil-uji.json", JSON.stringify(hasil, null, 2));
  process.exit(gagal.length ? 1 : 0);
}

main().catch((e) => { console.error("Skrip uji error:", e); process.exit(2); });
