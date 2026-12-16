// Membangkitkan koleksi + environment Postman dari daftar 53 kasus (docs/04).
// Pakai: node scripts/buat-koleksi-postman.mjs
import fs from "node:fs";

const PRE = `const J = () => { try { return pm.response.json(); } catch (e) { return {}; } };
const base = () => pm.environment.get("baseUrl");
const stok = (id, cb) => pm.sendRequest({ url: base() + "/buku/" + id, method: "GET" }, (e, r) => cb(r.json().data.stok));
const kirim = (metode, path, token, body, cb) => pm.sendRequest({ url: base() + path, method: metode, header: { "Content-Type": "application/json", Authorization: "Bearer " + token }, body: { mode: "raw", raw: JSON.stringify(body || {}) } }, (e, r) => cb(r));
const ST = (n) => pm.test("Status " + n, () => pm.response.to.have.status(n));
const OK = (v) => pm.test("success = " + v, () => pm.expect(J().success).to.eql(v));`;

const A = "{{tokenAdmin}}", M = "{{tokenMahasiswa}}";
const folders = [];
let cur;
const folder = (nama) => { cur = { name: nama, item: [] }; folders.push(cur); };// Membangkitkan koleksi + environment Postman dari daftar 53 kasus (docs/04).
// Pakai: node scripts/buat-koleksi-postman.mjs
import fs from "node:fs";

const PRE = `const J = () => { try { return pm.response.json(); } catch (e) { return {}; } };
const base = () => pm.environment.get("baseUrl");
const stok = (id, cb) => pm.sendRequest({ url: base() + "/buku/" + id, method: "GET" }, (e, r) => cb(r.json().data.stok));
const kirim = (metode, path, token, body, cb) => pm.sendRequest({ url: base() + path, method: metode, header: { "Content-Type": "application/json", Authorization: "Bearer " + token }, body: { mode: "raw", raw: JSON.stringify(body || {}) } }, (e, r) => cb(r));
const ST = (n) => pm.test("Status " + n, () => pm.response.to.have.status(n));
const OK = (v) => pm.test("success = " + v, () => pm.expect(J().success).to.eql(v));`;

const A = "{{tokenAdmin}}", M = "{{tokenMahasiswa}}";
const folders = [];
let cur;
const folder = (nama) => { cur = { name: nama, item: [] }; folders.push(cur); };
function t(id, nama, metode, path, { auth, body, raw, headers = [], pre = "", test }) {
  const header = [...headers];
  if (auth) header.push({ key: "Authorization", value: `Bearer ${auth}` });
  if (body !== undefined || raw !== undefined) header.push({ key: "Content-Type", value: "application/json" });
  const request = { method: metode, header, url: `{{baseUrl}}${path}` };
  if (body !== undefined || raw !== undefined) request.body = { mode: "raw", raw: raw ?? JSON.stringify(body, null, 2), options: { raw: { language: "json" } } };
  const event = [];
  if (pre) event.push({ listen: "prerequest", script: { type: "text/javascript", exec: (PRE + "\n" + pre).split("\n") } });
  event.push({ listen: "test", script: { type: "text/javascript", exec: (PRE + "\n" + test).split("\n") } });
  cur.item.push({ name: `${id} · ${nama}`, event, request });
}
const tok = (v) => `{{${v}}}`;

// ===== A =====
folder("A. Sistem dan Autentikasi");
t("API-01", "GET /health", "GET", "/health", { test: `ST(200); OK(true);` });
t("API-02", "Register data valid", "POST", "/auth/register", {
  pre: `pm.environment.set("emailBaru", "tester" + Date.now() + "@perpus.test"); pm.environment.set("nimBaru", String(Date.now()).slice(-10));`,
  body: { nama: "Tester Uji", email: "{{emailBaru}}", password: "rahasia123", nim: "{{nimBaru}}" },
  test: `ST(201); pm.test("role mahasiswa, tanpa password", () => { pm.expect(J().data.role).to.eql("mahasiswa"); pm.expect(J().data).to.not.have.property("password"); });` });
t("API-03", "Register dengan role admin (diabaikan)", "POST", "/auth/register", {
  pre: `pm.environment.set("email2", "coba" + Date.now() + "@perpus.test");`,
  body: { nama: "Coba Admin", email: "{{email2}}", password: "rahasia123", role: "admin" },
  test: `ST(201); pm.test("role tetap mahasiswa", () => pm.expect(J().data.role).to.eql("mahasiswa"));` });
t("API-04", "Register email sudah ada", "POST", "/auth/register", {
  body: { nama: "Tester Uji", email: "{{emailBaru}}", password: "rahasia123" },
  test: `ST(409); pm.test("pesan menyebut email", () => pm.expect(J().message).to.include("Email"));` });
t("API-05", "Register password < 8 karakter", "POST", "/auth/register", {
  body: { nama: "Budi Santoso", email: "budi.pendek@perpus.test", password: "123" },
  test: `ST(400); pm.test("errors per field", () => pm.expect(J().errors.map(e => e.field)).to.include("password"));` });
t("API-06", "Login kredensial benar", "POST", "/auth/login", {
  body: { email: "{{adminEmail}}", password: "{{adminPassword}}" },
  test: `ST(200); pm.test("ada token & anggota (tanpa password)", () => { pm.expect(J().data.token).to.be.a("string"); pm.expect(J().data.anggota.role).to.eql("admin"); pm.expect(J().data.anggota).to.not.have.property("password"); });
pm.environment.set("tokenAdmin", J().data.token);
pm.sendRequest({ url: base() + "/auth/login", method: "POST", header: { "Content-Type": "application/json" }, body: { mode: "raw", raw: JSON.stringify({ email: "mahasiswa1@perpus.test", password: "Mahasiswa123" }) } }, (e, r) => { pm.environment.set("tokenMahasiswa", r.json().data.token); });` });
t("API-07", "Login password salah", "POST", "/auth/login", {
  body: { email: "{{adminEmail}}", password: "salahsalah" },
  test: `ST(401); pm.environment.set("pesanLoginSalah", J().message); pm.test("pesan generik", () => pm.expect(J().message).to.eql("Email atau password salah"));` });
t("API-08", "Login email tidak terdaftar", "POST", "/auth/login", {
  body: { email: "tidakada@perpus.test", password: "salahsalah" },
  test: `ST(401); pm.test("pesan sama dengan API-07", () => pm.expect(J().message).to.eql(pm.environment.get("pesanLoginSalah")));` });
t("API-09", "GET /auth/me token valid", "GET", "/auth/me", { auth: tok("tokenAdmin"), test: `ST(200); pm.test("data pengguna", () => pm.expect(J().data.email).to.eql(pm.environment.get("adminEmail")));` });
t("API-10", "GET /auth/me tanpa token", "GET", "/auth/me", { test: `ST(401); OK(false);` });
t("API-11", "GET /auth/me token rusak", "GET", "/auth/me", { auth: "abc.def.ghi", test: `ST(401); OK(false);` });

// ===== B =====
folder("B. Buku");
t("API-12", "GET /buku tanpa token", "GET", "/buku", { test: `ST(200); pm.test("array buku + meta", () => { pm.expect(J().data).to.be.an("array").that.is.not.empty; pm.expect(J().meta.total).to.be.at.least(20); });` });
t("API-13", "GET /buku?q=rest", "GET", "/buku?q=rest", { test: `ST(200); pm.test("hanya yang cocok", () => { pm.expect(J().data.length).to.be.at.least(1); J().data.forEach(b => pm.expect((b.judul + b.penulis + b.isbn).toLowerCase()).to.include("rest")); });` });
t("API-14", "GET /buku?kategori=Jaringan", "GET", "/buku?kategori=Jaringan", { test: `ST(200); pm.test("hanya kategori Jaringan", () => { pm.expect(J().data.length).to.eql(3); J().data.forEach(b => pm.expect(b.kategori).to.eql("Jaringan")); });` });
t("API-15", "GET /buku/1", "GET", "/buku/1", { test: `ST(200); pm.test("id 1", () => pm.expect(J().data.id).to.eql(1));` });
t("API-16", "GET /buku/9999", "GET", "/buku/9999", { test: `ST(404); OK(false);` });
t("API-17", "GET /buku/abc", "GET", "/buku/abc", { test: `ST(400); pm.test("ada errors", () => pm.expect(J().errors).to.be.an("array"));` });
t("API-18", "POST /buku admin valid", "POST", "/buku", {
  auth: tok("tokenAdmin"), pre: `pm.environment.set("isbnBaru", "978-0-" + String(Date.now()).slice(-8));`,
  body: { judul: "Buku Uji API", penulis: "Penguji", isbn: "{{isbnBaru}}", kategori: "Uji", stok: 2 },
  test: `ST(201); pm.environment.set("bukuId", J().data.id); pm.test("id terbentuk", () => pm.expect(J().data.id).to.be.a("number"));` });
t("API-19", "POST /buku field kosong", "POST", "/buku", { auth: tok("tokenAdmin"), body: {}, test: `ST(400); pm.test("errors >= 3", () => pm.expect(J().errors.length).to.be.at.least(3));` });
t("API-20", "POST /buku stok negatif", "POST", "/buku", { auth: tok("tokenAdmin"), body: { judul: "X", penulis: "Y", isbn: "978-neg", stok: -5 }, test: `ST(400); pm.test("error di field stok", () => pm.expect(J().errors.map(e => e.field)).to.include("stok"));` });
t("API-21", "POST /buku ISBN duplikat", "POST", "/buku", { auth: tok("tokenAdmin"), body: { judul: "Dup", penulis: "Y", isbn: "{{isbnBaru}}", stok: 1 }, test: `ST(409); pm.test("pesan ISBN", () => pm.expect(J().message).to.include("ISBN"));` });
t("API-22", "POST /buku token mahasiswa", "POST", "/buku", { auth: tok("tokenMahasiswa"), body: { judul: "Dup", penulis: "Y", isbn: "978-x-1", stok: 1 }, test: `ST(403); OK(false);` });
t("API-23", "POST /buku tanpa token", "POST", "/buku", { body: { judul: "Dup", penulis: "Y", isbn: "978-x-2", stok: 1 }, test: `ST(401); OK(false);` });
t("API-24", "PUT /buku/:id admin valid", "PUT", "/buku/{{bukuId}}", { auth: tok("tokenAdmin"), body: { judul: "Buku Uji API (Revisi)", penulis: "Penguji", isbn: "{{isbnBaru}}", kategori: "Uji", stok: 4 }, test: `ST(200); pm.test("data berubah", () => { pm.expect(J().data.judul).to.eql("Buku Uji API (Revisi)"); pm.expect(J().data.stok).to.eql(4); });` });
t("API-25", "PUT /buku/9999", "PUT", "/buku/9999", { auth: tok("tokenAdmin"), body: { judul: "X", penulis: "Y", isbn: "978-x-3", stok: 1 }, test: `ST(404); OK(false);` });
t("API-26", "DELETE /buku/:id tanpa riwayat", "DELETE", "/buku/{{bukuId}}", { auth: tok("tokenAdmin"), test: `ST(200); OK(true); pm.test("balasan JSON (bukan 204)", () => pm.expect(J()).to.have.property("success"));
pm.sendRequest({ url: base() + "/buku/" + pm.environment.get("bukuId"), method: "GET" }, (e, r) => pm.test("GET sesudah hapus = 404", () => pm.expect(r.code).to.eql(404)));` });
t("API-27", "DELETE /buku/1 (punya riwayat)", "DELETE", "/buku/1", { auth: tok("tokenAdmin"), test: `ST(409); OK(false);` });
t("API-28", "DELETE /buku/2 token mahasiswa", "DELETE", "/buku/2", { auth: tok("tokenMahasiswa"), test: `ST(403); OK(false);` });

// ===== C =====
folder("C. Anggota");
t("API-29", "GET /anggota admin", "GET", "/anggota", { auth: tok("tokenAdmin"), test: `ST(200); pm.test("tanpa field password/hash", () => { pm.expect(pm.response.text()).to.not.include("password"); pm.expect(pm.response.text()).to.not.match(/\\$2[aby]\\$/); });` });
t("API-30", "GET /anggota mahasiswa", "GET", "/anggota", { auth: tok("tokenMahasiswa"), test: `ST(403); OK(false);` });
t("API-31", "POST /anggota admin valid", "POST", "/anggota", {
  auth: tok("tokenAdmin"), pre: `pm.environment.set("emailAnggota", "baru" + Date.now() + "@perpus.test");`,
  body: { nama: "Anggota Baru Uji", email: "{{emailAnggota}}", password: "rahasia123", nim: null },
  test: `ST(201); pm.environment.set("anggotaId", J().data.id); pm.test("tanpa password", () => pm.expect(J().data).to.not.have.property("password"));` });
t("API-32", "PUT /anggota/:id", "PUT", "/anggota/{{anggotaId}}", { auth: tok("tokenAdmin"), body: { nama: "Anggota Uji Diubah", email: "{{emailAnggota}}", nim: "1462400999", role: "mahasiswa" }, test: `ST(200); pm.test("nama berubah", () => pm.expect(J().data.nama).to.eql("Anggota Uji Diubah"));` });
t("API-33", "DELETE /anggota/2 (pinjaman aktif)", "DELETE", "/anggota/2", { auth: tok("tokenAdmin"), test: `ST(409); OK(false);` });
t("API-34", "DELETE /anggota/:id (tanpa pinjaman)", "DELETE", "/anggota/{{anggotaId}}", { auth: tok("tokenAdmin"), test: `ST(200); OK(true);` });

// ===== D =====
folder("D. Peminjaman dan Stok");
t("API-35", "POST /peminjaman valid (stok -1)", "POST", "/peminjaman", {
  auth: tok("tokenAdmin"), pre: `stok(3, v => pm.environment.set("stokAwal35", v));`,
  body: { anggotaId: 6, bukuId: 3 },
  test: `ST(201); pm.environment.set("peminjamanId", J().data.id);
pm.test("jatuh tempo = pinjam + 7 hari", () => pm.expect((new Date(J().data.tanggalJatuhTempo) - new Date(J().data.tanggalPinjam)) / 86400000).to.eql(7));
stok(3, v => pm.test("stok berkurang 1", () => pm.expect(v).to.eql(Number(pm.environment.get("stokAwal35")) - 1)));` });
t("API-36", "POST /peminjaman anggota tidak ada", "POST", "/peminjaman", { auth: tok("tokenAdmin"), body: { anggotaId: 9999, bukuId: 3 }, test: `ST(404); OK(false);` });
t("API-37", "POST /peminjaman buku tidak ada", "POST", "/peminjaman", { auth: tok("tokenAdmin"), body: { anggotaId: 6, bukuId: 9999 }, test: `ST(404); OK(false);` });
t("API-38", "POST /peminjaman stok 0", "POST", "/peminjaman", {
  auth: tok("tokenAdmin"), pre: `stok(9, v => pm.environment.set("stok38", v));`, body: { anggotaId: 3, bukuId: 9 },
  test: `ST(400); stok(9, v => pm.test("stok tidak berubah (0)", () => { pm.expect(v).to.eql(0); pm.expect(v).to.eql(Number(pm.environment.get("stok38"))); }));` });
t("API-39", "POST /peminjaman pinjaman aktif sudah 3", "POST", "/peminjaman", {
  auth: tok("tokenAdmin"),
  pre: `kirim("POST", "/peminjaman", pm.environment.get("tokenAdmin"), { anggotaId: 6, bukuId: 4 }, () => kirim("POST", "/peminjaman", pm.environment.get("tokenAdmin"), { anggotaId: 6, bukuId: 7 }, () => stok(8, v => pm.environment.set("stok39", v))));`,
  body: { anggotaId: 6, bukuId: 8 },
  test: `ST(400); pm.test("pesan batas", () => pm.expect(J().message).to.match(/batas|maksimal/i)); stok(8, v => pm.test("stok tidak berubah", () => pm.expect(v).to.eql(Number(pm.environment.get("stok39")))));` });
t("API-40", "POST /peminjaman buku sama masih aktif", "POST", "/peminjaman", { auth: tok("tokenAdmin"), body: { anggotaId: 5, bukuId: 13 }, test: `ST(400); pm.test("pesan buku sama", () => pm.expect(J().message).to.match(/sama/i));` });
t("API-41", "POST /peminjaman token mahasiswa", "POST", "/peminjaman", { auth: tok("tokenMahasiswa"), body: { anggotaId: 2, bukuId: 5 }, test: `ST(403); OK(false);` });
t("API-42", "PUT /peminjaman/:id pengembalian valid (stok +1)", "PUT", "/peminjaman/{{peminjamanId}}", {
  auth: tok("tokenAdmin"), pre: `stok(3, v => pm.environment.set("stok42", v));`, body: {},
  test: `ST(200); pm.test("status dikembalikan", () => { pm.expect(J().data.status).to.eql("dikembalikan"); pm.expect(J().data.tanggalKembali).to.be.a("string"); });
stok(3, v => pm.test("stok bertambah 1", () => { pm.expect(v).to.eql(Number(pm.environment.get("stok42")) + 1); pm.environment.set("stokSesudah42", v); }));` });
t("API-43", "PUT /peminjaman/:id sudah dikembalikan", "PUT", "/peminjaman/{{peminjamanId}}", {
  auth: tok("tokenAdmin"), body: {},
  test: `ST(400); pm.test("pesan sudah dikembalikan", () => pm.expect(J().message).to.match(/sudah dikembalikan/i)); stok(3, v => pm.test("stok TIDAK naik lagi", () => pm.expect(v).to.eql(Number(pm.environment.get("stokSesudah42")))));` });
t("API-44", "PUT /peminjaman/5 terlambat (denda)", "PUT", "/peminjaman/5", {
  auth: tok("tokenAdmin"),
  pre: `pm.sendRequest({ url: base() + "/peminjaman/5", method: "GET", header: { Authorization: "Bearer " + pm.environment.get("tokenAdmin") } }, (e, r) => { const jt = r.json().data.tanggalJatuhTempo; pm.environment.set("terlambat44", String(r.json().data.terlambat)); pm.environment.set("tglKembali44", new Date(new Date(jt).getTime() + 3 * 86400000).toISOString().slice(0, 10)); });`,
  body: { tanggalKembali: "{{tglKembali44}}" },
  test: `ST(200); pm.test("tercatat terlambat sebelum dikembalikan", () => pm.expect(pm.environment.get("terlambat44")).to.eql("true")); pm.test("denda 3 hari = Rp3000", () => pm.expect(J().data.denda).to.eql(3000));` });
t("API-45", "GET /peminjaman admin", "GET", "/peminjaman", { auth: tok("tokenAdmin"), test: `ST(200); pm.test("semua peminjaman + relasi + terlambat", () => { pm.expect(J().data.length).to.be.at.least(5); pm.expect(J().data[0].anggota.nama).to.be.a("string"); pm.expect(J().data[0].buku.judul).to.be.a("string"); pm.expect(J().data[0]).to.have.property("terlambat"); });` });
t("API-46", "GET /peminjaman mahasiswa (hanya miliknya)", "GET", "/peminjaman?anggotaId=3", { auth: tok("tokenMahasiswa"), test: `ST(200); pm.test("semua milik anggota 2 (query anggotaId diabaikan)", () => { pm.expect(J().data.length).to.be.at.least(1); J().data.forEach(p => pm.expect(p.anggotaId).to.eql(2)); });` });
t("API-47", "GET /peminjaman/2 milik orang lain", "GET", "/peminjaman/2", { auth: tok("tokenMahasiswa"), test: `ST(403); OK(false);` });

// ===== E =====
folder("E. Keamanan dan Penanganan Error");
t("API-48", "SQL Injection pada q", "GET", "/buku?q=%27%20OR%20%271%27%3D%271", { test: `ST(200); pm.test("tidak error SQL, hasil kosong", () => pm.expect(J().data).to.have.lengthOf(0)); pm.sendRequest({ url: base() + "/buku", method: "GET" }, (e, r) => pm.test("tabel buku utuh", () => pm.expect(r.json().meta.total).to.be.at.least(20)));` });
t("API-49", "Body JSON rusak", "POST", "/auth/login", { raw: '{"email": "a@b.c", "password": ', test: `ST(400); OK(false); pm.test("balasan JSON, bukan HTML", () => pm.expect(pm.response.text()).to.not.include("<html"));` });
t("API-50", "Rute tidak ada", "GET", "/tidak-ada", { test: `ST(404); OK(false);` });
t("API-51", "Origin tidak diizinkan (CORS)", "GET", "/buku", {
  headers: [{ key: "Origin", value: "http://evil.example" }],
  test: `ST(200); pm.test("tanpa header Access-Control-Allow-Origin", () => pm.expect(pm.response.headers.has("Access-Control-Allow-Origin")).to.eql(false));
pm.sendRequest({ url: base() + "/buku", method: "GET", header: { Origin: "http://localhost:5173" } }, (e, r) => pm.test("origin sah diizinkan", () => pm.expect(r.headers.get("Access-Control-Allow-Origin")).to.eql("http://localhost:5173")));` });
t("API-52", "Galat tak terduga (500 generik) [manual]", "GET", "/buku", {
  test: `// Uji manual: hentikan PostgreSQL lalu kirim permintaan ini. Bila DB hidup, uji dilewati.
if (pm.response.code === 500) { pm.test("500 pesan generik, tanpa stack trace", () => { pm.expect(J().success).to.eql(false); pm.expect(J().message).to.eql("Terjadi kesalahan pada server"); pm.expect(pm.response.text()).to.not.match(/at .*\\.(ts|js)|stack|node_modules/); }); } else { pm.test.skip("DB hidup: hentikan PostgreSQL untuk memicu 500"); }` });
t("API-53", "Log tiap permintaan [lihat konsol server]", "GET", "/health", { test: `ST(200); // Bukti: baris log "[waktu] GET /api/health 200 Xms" tampil di terminal server.` });

const koleksi = {
  info: { name: "Perpustakaan Universitas API", description: "53 kasus uji docs/04. Jalankan seed dulu (npm run seed). Isi adminPassword di environment.", schema: "https://schema.getpostman.com/json/collection/v2.1.0/collection.json" },
  item: folders,
};
const env = {
  name: "Perpustakaan (lokal)",
  values: [
    { key: "baseUrl", value: "http://localhost:3000/api", enabled: true },
    { key: "adminEmail", value: "admin@perpus.test", enabled: true },
    { key: "adminPassword", value: "ISI_PASSWORD_ADMIN_DARI_ENV", enabled: true },
    ...["tokenAdmin", "tokenMahasiswa", "bukuId", "anggotaId", "peminjamanId"].map((k) => ({ key: k, value: "", enabled: true })),
  ],
  _postman_variable_scope: "environment",
};
fs.writeFileSync("postman/Perpustakaan.postman_collection.json", JSON.stringify(koleksi, null, 2));
fs.writeFileSync("postman/Perpustakaan.postman_environment.json", JSON.stringify(env, null, 2));
console.log("Koleksi dibuat:", folders.reduce((n, f) => n + f.item.length, 0), "kasus");

// Membangkitkan koleksi + environment Postman dari daftar 53 kasus (docs/04).
// Pakai: node scripts/buat-koleksi-postman.mjs
import fs from "node:fs";

const PRE = `const J = () => { try { return pm.response.json(); } catch (e) { return {}; } };
const base = () => pm.environment.get("baseUrl");
const stok = (id, cb) => pm.sendRequest({ url: base() + "/buku/" + id, method: "GET" }, (e, r) => cb(r.json().data.stok));
const kirim = (metode, path, token, body, cb) => pm.sendRequest({ url: base() + path, method: metode, header: { "Content-Type": "application/json", Authorization: "Bearer " + token }, body: { mode: "raw", raw: JSON.stringify(body || {}) } }, (e, r) => cb(r));
const ST = (n) => pm.test("Status " + n, () => pm.response.to.have.status(n));
const OK = (v) => pm.test("success = " + v, () => pm.expect(J().success).to.eql(v));`;

const A = "{{tokenAdmin}}", M = "{{tokenMahasiswa}}";
const folders = [];
let cur;
const folder = (nama) => { cur = { name: nama, item: [] }; folders.push(cur); };
function t(id, nama, metode, path, { auth, body, raw, headers = [], pre = "", test }) {
  const header = [...headers];
  if (auth) header.push({ key: "Authorization", value: `Bearer ${auth}` });
  if (body !== undefined || raw !== undefined) header.push({ key: "Content-Type", value: "application/json" });
  const request = { method: metode, header, url: `{{baseUrl}}${path}` };
  if (body !== undefined || raw !== undefined) request.body = { mode: "raw", raw: raw ?? JSON.stringify(body, null, 2), options: { raw: { language: "json" } } };
  const event = [];
  if (pre) event.push({ listen: "prerequest", script: { type: "text/javascript", exec: (PRE + "\n" + pre).split("\n") } });
  event.push({ listen: "test", script: { type: "text/javascript", exec: (PRE + "\n" + test).split("\n") } });
  cur.item.push({ name: `${id} · ${nama}`, event, request });
}
const tok = (v) => `{{${v}}}`;

// ===== A =====
folder("A. Sistem dan Autentikasi");
t("API-01", "GET /health", "GET", "/health", { test: `ST(200); OK(true);` });
t("API-02", "Register data valid", "POST", "/auth/register", {
  pre: `pm.environment.set("emailBaru", "tester" + Date.now() + "@perpus.test"); pm.environment.set("nimBaru", String(Date.now()).slice(-10));`,
  body: { nama: "Tester Uji", email: "{{emailBaru}}", password: "rahasia123", nim: "{{nimBaru}}" },
  test: `ST(201); pm.test("role mahasiswa, tanpa password", () => { pm.expect(J().data.role).to.eql("mahasiswa"); pm.expect(J().data).to.not.have.property("password"); });` });
t("API-03", "Register dengan role admin (diabaikan)", "POST", "/auth/register", {
  pre: `pm.environment.set("email2", "coba" + Date.now() + "@perpus.test");`,
  body: { nama: "Coba Admin", email: "{{email2}}", password: "rahasia123", role: "admin" },
  test: `ST(201); pm.test("role tetap mahasiswa", () => pm.expect(J().data.role).to.eql("mahasiswa"));` });
t("API-04", "Register email sudah ada", "POST", "/auth/register", {
  body: { nama: "Tester Uji", email: "{{emailBaru}}", password: "rahasia123" },
  test: `ST(409); pm.test("pesan menyebut email", () => pm.expect(J().message).to.include("Email"));` });
t("API-05", "Register password < 8 karakter", "POST", "/auth/register", {
  body: { nama: "Budi Santoso", email: "budi.pendek@perpus.test", password: "123" },
  test: `ST(400); pm.test("errors per field", () => pm.expect(J().errors.map(e => e.field)).to.include("password"));` });
t("API-06", "Login kredensial benar", "POST", "/auth/login", {
  body: { email: "{{adminEmail}}", password: "{{adminPassword}}" },
  test: `ST(200); pm.test("ada token & anggota (tanpa password)", () => { pm.expect(J().data.token).to.be.a("string"); pm.expect(J().data.anggota.role).to.eql("admin"); pm.expect(J().data.anggota).to.not.have.property("password"); });
pm.environment.set("tokenAdmin", J().data.token);
pm.sendRequest({ url: base() + "/auth/login", method: "POST", header: { "Content-Type": "application/json" }, body: { mode: "raw", raw: JSON.stringify({ email: "mahasiswa1@perpus.test", password: "Mahasiswa123" }) } }, (e, r) => { pm.environment.set("tokenMahasiswa", r.json().data.token); });` });
t("API-07", "Login password salah", "POST", "/auth/login", {
  body: { email: "{{adminEmail}}", password: "salahsalah" },
  test: `ST(401); pm.environment.set("pesanLoginSalah", J().message); pm.test("pesan generik", () => pm.expect(J().message).to.eql("Email atau password salah"));` });
t("API-08", "Login email tidak terdaftar", "POST", "/auth/login", {
  body: { email: "tidakada@perpus.test", password: "salahsalah" },
  test: `ST(401); pm.test("pesan sama dengan API-07", () => pm.expect(J().message).to.eql(pm.environment.get("pesanLoginSalah")));` });
t("API-09", "GET /auth/me token valid", "GET", "/auth/me", { auth: tok("tokenAdmin"), test: `ST(200); pm.test("data pengguna", () => pm.expect(J().data.email).to.eql(pm.environment.get("adminEmail")));` });
t("API-10", "GET /auth/me tanpa token", "GET", "/auth/me", { test: `ST(401); OK(false);` });
t("API-11", "GET /auth/me token rusak", "GET", "/auth/me", { auth: "abc.def.ghi", test: `ST(401); OK(false);` });

// ===== B =====
folder("B. Buku");
t("API-12", "GET /buku tanpa token", "GET", "/buku", { test: `ST(200); pm.test("array buku + meta", () => { pm.expect(J().data).to.be.an("array").that.is.not.empty; pm.expect(J().meta.total).to.be.at.least(20); });` });
t("API-13", "GET /buku?q=rest", "GET", "/buku?q=rest", { test: `ST(200); pm.test("hanya yang cocok", () => { pm.expect(J().data.length).to.be.at.least(1); J().data.forEach(b => pm.expect((b.judul + b.penulis + b.isbn).toLowerCase()).to.include("rest")); });` });
t("API-14", "GET /buku?kategori=Jaringan", "GET", "/buku?kategori=Jaringan", { test: `ST(200); pm.test("hanya kategori Jaringan", () => { pm.expect(J().data.length).to.eql(3); J().data.forEach(b => pm.expect(b.kategori).to.eql("Jaringan")); });` });
t("API-15", "GET /buku/1", "GET", "/buku/1", { test: `ST(200); pm.test("id 1", () => pm.expect(J().data.id).to.eql(1));` });
t("API-16", "GET /buku/9999", "GET", "/buku/9999", { test: `ST(404); OK(false);` });
t("API-17", "GET /buku/abc", "GET", "/buku/abc", { test: `ST(400); pm.test("ada errors", () => pm.expect(J().errors).to.be.an("array"));` });
t("API-18", "POST /buku admin valid", "POST", "/buku", {
  auth: tok("tokenAdmin"), pre: `pm.environment.set("isbnBaru", "978-0-" + String(Date.now()).slice(-8));`,
  body: { judul: "Buku Uji API", penulis: "Penguji", isbn: "{{isbnBaru}}", kategori: "Uji", stok: 2 },
  test: `ST(201); pm.environment.set("bukuId", J().data.id); pm.test("id terbentuk", () => pm.expect(J().data.id).to.be.a("number"));` });
t("API-19", "POST /buku field kosong", "POST", "/buku", { auth: tok("tokenAdmin"), body: {}, test: `ST(400); pm.test("errors >= 3", () => pm.expect(J().errors.length).to.be.at.least(3));` });
t("API-20", "POST /buku stok negatif", "POST", "/buku", { auth: tok("tokenAdmin"), body: { judul: "X", penulis: "Y", isbn: "978-neg", stok: -5 }, test: `ST(400); pm.test("error di field stok", () => pm.expect(J().errors.map(e => e.field)).to.include("stok"));` });
t("API-21", "POST /buku ISBN duplikat", "POST", "/buku", { auth: tok("tokenAdmin"), body: { judul: "Dup", penulis: "Y", isbn: "{{isbnBaru}}", stok: 1 }, test: `ST(409); pm.test("pesan ISBN", () => pm.expect(J().message).to.include("ISBN"));` });
t("API-22", "POST /buku token mahasiswa", "POST", "/buku", { auth: tok("tokenMahasiswa"), body: { judul: "Dup", penulis: "Y", isbn: "978-x-1", stok: 1 }, test: `ST(403); OK(false);` });
t("API-23", "POST /buku tanpa token", "POST", "/buku", { body: { judul: "Dup", penulis: "Y", isbn: "978-x-2", stok: 1 }, test: `ST(401); OK(false);` });
t("API-24", "PUT /buku/:id admin valid", "PUT", "/buku/{{bukuId}}", { auth: tok("tokenAdmin"), body: { judul: "Buku Uji API (Revisi)", penulis: "Penguji", isbn: "{{isbnBaru}}", kategori: "Uji", stok: 4 }, test: `ST(200); pm.test("data berubah", () => { pm.expect(J().data.judul).to.eql("Buku Uji API (Revisi)"); pm.expect(J().data.stok).to.eql(4); });` });
t("API-25", "PUT /buku/9999", "PUT", "/buku/9999", { auth: tok("tokenAdmin"), body: { judul: "X", penulis: "Y", isbn: "978-x-3", stok: 1 }, test: `ST(404); OK(false);` });
t("API-26", "DELETE /buku/:id tanpa riwayat", "DELETE", "/buku/{{bukuId}}", { auth: tok("tokenAdmin"), test: `ST(200); OK(true); pm.test("balasan JSON (bukan 204)", () => pm.expect(J()).to.have.property("success"));
pm.sendRequest({ url: base() + "/buku/" + pm.environment.get("bukuId"), method: "GET" }, (e, r) => pm.test("GET sesudah hapus = 404", () => pm.expect(r.code).to.eql(404)));` });
t("API-27", "DELETE /buku/1 (punya riwayat)", "DELETE", "/buku/1", { auth: tok("tokenAdmin"), test: `ST(409); OK(false);` });
t("API-28", "DELETE /buku/2 token mahasiswa", "DELETE", "/buku/2", { auth: tok("tokenMahasiswa"), test: `ST(403); OK(false);` });

// ===== C =====
folder("C. Anggota");
t("API-29", "GET /anggota admin", "GET", "/anggota", { auth: tok("tokenAdmin"), test: `ST(200); pm.test("tanpa field password/hash", () => { pm.expect(pm.response.text()).to.not.include("password"); pm.expect(pm.response.text()).to.not.match(/\\$2[aby]\\$/); });` });
t("API-30", "GET /anggota mahasiswa", "GET", "/anggota", { auth: tok("tokenMahasiswa"), test: `ST(403); OK(false);` });
t("API-31", "POST /anggota admin valid", "POST", "/anggota", {
  auth: tok("tokenAdmin"), pre: `pm.environment.set("emailAnggota", "baru" + Date.now() + "@perpus.test");`,
  body: { nama: "Anggota Baru Uji", email: "{{emailAnggota}}", password: "rahasia123", nim: null },
  test: `ST(201); pm.environment.set("anggotaId", J().data.id); pm.test("tanpa password", () => pm.expect(J().data).to.not.have.property("password"));` });
t("API-32", "PUT /anggota/:id", "PUT", "/anggota/{{anggotaId}}", { auth: tok("tokenAdmin"), body: { nama: "Anggota Uji Diubah", email: "{{emailAnggota}}", nim: "1462400999", role: "mahasiswa" }, test: `ST(200); pm.test("nama berubah", () => pm.expect(J().data.nama).to.eql("Anggota Uji Diubah"));` });
t("API-33", "DELETE /anggota/2 (pinjaman aktif)", "DELETE", "/anggota/2", { auth: tok("tokenAdmin"), test: `ST(409); OK(false);` });
t("API-34", "DELETE /anggota/:id (tanpa pinjaman)", "DELETE", "/anggota/{{anggotaId}}", { auth: tok("tokenAdmin"), test: `ST(200); OK(true);` });

// ===== D =====
folder("D. Peminjaman dan Stok");
t("API-35", "POST /peminjaman valid (stok -1)", "POST", "/peminjaman", {
  auth: tok("tokenAdmin"), pre: `stok(3, v => pm.environment.set("stokAwal35", v));`,
  body: { anggotaId: 6, bukuId: 3 },
  test: `ST(201); pm.environment.set("peminjamanId", J().data.id);
pm.test("jatuh tempo = pinjam + 7 hari", () => pm.expect((new Date(J().data.tanggalJatuhTempo) - new Date(J().data.tanggalPinjam)) / 86400000).to.eql(7));
stok(3, v => pm.test("stok berkurang 1", () => pm.expect(v).to.eql(Number(pm.environment.get("stokAwal35")) - 1)));` });
t("API-36", "POST /peminjaman anggota tidak ada", "POST", "/peminjaman", { auth: tok("tokenAdmin"), body: { anggotaId: 9999, bukuId: 3 }, test: `ST(404); OK(false);` });
t("API-37", "POST /peminjaman buku tidak ada", "POST", "/peminjaman", { auth: tok("tokenAdmin"), body: { anggotaId: 6, bukuId: 9999 }, test: `ST(404); OK(false);` });
t("API-38", "POST /peminjaman stok 0", "POST", "/peminjaman", {
  auth: tok("tokenAdmin"), pre: `stok(9, v => pm.environment.set("stok38", v));`, body: { anggotaId: 3, bukuId: 9 },
  test: `ST(400); stok(9, v => pm.test("stok tidak berubah (0)", () => { pm.expect(v).to.eql(0); pm.expect(v).to.eql(Number(pm.environment.get("stok38"))); }));` });
t("API-39", "POST /peminjaman pinjaman aktif sudah 3", "POST", "/peminjaman", {
  auth: tok("tokenAdmin"),
  pre: `kirim("POST", "/peminjaman", pm.environment.get("tokenAdmin"), { anggotaId: 6, bukuId: 4 }, () => kirim("POST", "/peminjaman", pm.environment.get("tokenAdmin"), { anggotaId: 6, bukuId: 7 }, () => stok(8, v => pm.environment.set("stok39", v))));`,
  body: { anggotaId: 6, bukuId: 8 },
  test: `ST(400); pm.test("pesan batas", () => pm.expect(J().message).to.match(/batas|maksimal/i)); stok(8, v => pm.test("stok tidak berubah", () => pm.expect(v).to.eql(Number(pm.environment.get("stok39")))));` });
t("API-40", "POST /peminjaman buku sama masih aktif", "POST", "/peminjaman", { auth: tok("tokenAdmin"), body: { anggotaId: 5, bukuId: 13 }, test: `ST(400); pm.test("pesan buku sama", () => pm.expect(J().message).to.match(/sama/i));` });
t("API-41", "POST /peminjaman token mahasiswa", "POST", "/peminjaman", { auth: tok("tokenMahasiswa"), body: { anggotaId: 2, bukuId: 5 }, test: `ST(403); OK(false);` });
t("API-42", "PUT /peminjaman/:id pengembalian valid (stok +1)", "PUT", "/peminjaman/{{peminjamanId}}", {
  auth: tok("tokenAdmin"), pre: `stok(3, v => pm.environment.set("stok42", v));`, body: {},
  test: `ST(200); pm.test("status dikembalikan", () => { pm.expect(J().data.status).to.eql("dikembalikan"); pm.expect(J().data.tanggalKembali).to.be.a("string"); });
stok(3, v => pm.test("stok bertambah 1", () => { pm.expect(v).to.eql(Number(pm.environment.get("stok42")) + 1); pm.environment.set("stokSesudah42", v); }));` });
t("API-43", "PUT /peminjaman/:id sudah dikembalikan", "PUT", "/peminjaman/{{peminjamanId}}", {
  auth: tok("tokenAdmin"), body: {},
  test: `ST(400); pm.test("pesan sudah dikembalikan", () => pm.expect(J().message).to.match(/sudah dikembalikan/i)); stok(3, v => pm.test("stok TIDAK naik lagi", () => pm.expect(v).to.eql(Number(pm.environment.get("stokSesudah42")))));` });
t("API-44", "PUT /peminjaman/5 terlambat (denda)", "PUT", "/peminjaman/5", {
  auth: tok("tokenAdmin"),
  pre: `pm.sendRequest({ url: base() + "/peminjaman/5", method: "GET", header: { Authorization: "Bearer " + pm.environment.get("tokenAdmin") } }, (e, r) => { const jt = r.json().data.tanggalJatuhTempo; pm.environment.set("terlambat44", String(r.json().data.terlambat)); pm.environment.set("tglKembali44", new Date(new Date(jt).getTime() + 3 * 86400000).toISOString().slice(0, 10)); });`,
  body: { tanggalKembali: "{{tglKembali44}}" },
  test: `ST(200); pm.test("tercatat terlambat sebelum dikembalikan", () => pm.expect(pm.environment.get("terlambat44")).to.eql("true")); pm.test("denda 3 hari = Rp3000", () => pm.expect(J().data.denda).to.eql(3000));` });
t("API-45", "GET /peminjaman admin", "GET", "/peminjaman", { auth: tok("tokenAdmin"), test: `ST(200); pm.test("semua peminjaman + relasi + terlambat", () => { pm.expect(J().data.length).to.be.at.least(5); pm.expect(J().data[0].anggota.nama).to.be.a("string"); pm.expect(J().data[0].buku.judul).to.be.a("string"); pm.expect(J().data[0]).to.have.property("terlambat"); });` });
t("API-46", "GET /peminjaman mahasiswa (hanya miliknya)", "GET", "/peminjaman?anggotaId=3", { auth: tok("tokenMahasiswa"), test: `ST(200); pm.test("semua milik anggota 2 (query anggotaId diabaikan)", () => { pm.expect(J().data.length).to.be.at.least(1); J().data.forEach(p => pm.expect(p.anggotaId).to.eql(2)); });` });
t("API-47", "GET /peminjaman/2 milik orang lain", "GET", "/peminjaman/2", { auth: tok("tokenMahasiswa"), test: `ST(403); OK(false);` });

// ===== E =====
folder("E. Keamanan dan Penanganan Error");
t("API-48", "SQL Injection pada q", "GET", "/buku?q=%27%20OR%20%271%27%3D%271", { test: `ST(200); pm.test("tidak error SQL, hasil kosong", () => pm.expect(J().data).to.have.lengthOf(0)); pm.sendRequest({ url: base() + "/buku", method: "GET" }, (e, r) => pm.test("tabel buku utuh", () => pm.expect(r.json().meta.total).to.be.at.least(20)));` });
t("API-49", "Body JSON rusak", "POST", "/auth/login", { raw: '{"email": "a@b.c", "password": ', test: `ST(400); OK(false); pm.test("balasan JSON, bukan HTML", () => pm.expect(pm.response.text()).to.not.include("<html"));` });
t("API-50", "Rute tidak ada", "GET", "/tidak-ada", { test: `ST(404); OK(false);` });
t("API-51", "Origin tidak diizinkan (CORS)", "GET", "/buku", {
  headers: [{ key: "Origin", value: "http://evil.example" }],
  test: `ST(200); pm.test("tanpa header Access-Control-Allow-Origin", () => pm.expect(pm.response.headers.has("Access-Control-Allow-Origin")).to.eql(false));
pm.sendRequest({ url: base() + "/buku", method: "GET", header: { Origin: "http://localhost:5173" } }, (e, r) => pm.test("origin sah diizinkan", () => pm.expect(r.headers.get("Access-Control-Allow-Origin")).to.eql("http://localhost:5173")));` });
t("API-52", "Galat tak terduga (500 generik) [manual]", "GET", "/buku", {
  test: `// Uji manual: hentikan PostgreSQL lalu kirim permintaan ini. Bila DB hidup, uji dilewati.
if (pm.response.code === 500) { pm.test("500 pesan generik, tanpa stack trace", () => { pm.expect(J().success).to.eql(false); pm.expect(J().message).to.eql("Terjadi kesalahan pada server"); pm.expect(pm.response.text()).to.not.match(/at .*\\.(ts|js)|stack|node_modules/); }); } else { pm.test.skip("DB hidup: hentikan PostgreSQL untuk memicu 500"); }` });
t("API-53", "Log tiap permintaan [lihat konsol server]", "GET", "/health", { test: `ST(200); // Bukti: baris log "[waktu] GET /api/health 200 Xms" tampil di terminal server.` });

const koleksi = {
  info: { name: "Perpustakaan Universitas API", description: "53 kasus uji docs/04. Jalankan seed dulu (npm run seed). Isi adminPassword di environment.", schema: "https://schema.getpostman.com/json/collection/v2.1.0/collection.json" },
  item: folders,
};
const env = {
  name: "Perpustakaan (lokal)",
  values: [
    { key: "baseUrl", value: "http://localhost:3000/api", enabled: true },
    { key: "adminEmail", value: "admin@perpus.test", enabled: true },
    { key: "adminPassword", value: "ISI_PASSWORD_ADMIN_DARI_ENV", enabled: true },
    ...["tokenAdmin", "tokenMahasiswa", "bukuId", "anggotaId", "peminjamanId"].map((k) => ({ key: k, value: "", enabled: true })),
  ],
  _postman_variable_scope: "environment",
};
fs.writeFileSync("postman/Perpustakaan.postman_collection.json", JSON.stringify(koleksi, null, 2));
fs.writeFileSync("postman/Perpustakaan.postman_environment.json", JSON.stringify(env, null, 2));
console.log("Koleksi dibuat:", folders.reduce((n, f) => n + f.item.length, 0), "kasus");

function t(id, nama, metode, path, { auth, body, raw, headers = [], pre = "", test }) {
  const header = [...headers];
  if (auth) header.push({ key: "Authorization", value: `Bearer ${auth}` });
  if (body !== undefined || raw !== undefined) header.push({ key: "Content-Type", value: "application/json" });
  const request = { method: metode, header, url: `{{baseUrl}}${path}` };
  if (body !== undefined || raw !== undefined) request.body = { mode: "raw", raw: raw ?? JSON.stringify(body, null, 2), options: { raw: { language: "json" } } };
  const event = [];
  if (pre) event.push({ listen: "prerequest", script: { type: "text/javascript", exec: (PRE + "\n" + pre).split("\n") } });
  event.push({ listen: "test", script: { type: "text/javascript", exec: (PRE + "\n" + test).split("\n") } });
  cur.item.push({ name: `${id} · ${nama}`, event, request });
}
const tok = (v) => `{{${v}}}`;

// ===== A =====
folder("A. Sistem dan Autentikasi");
t("API-01", "GET /health", "GET", "/health", { test: `ST(200); OK(true);` });
t("API-02", "Register data valid", "POST", "/auth/register", {
  pre: `pm.environment.set("emailBaru", "tester" + Date.now() + "@perpus.test"); pm.environment.set("nimBaru", String(Date.now()).slice(-10));`,
  body: { nama: "Tester Uji", email: "{{emailBaru}}", password: "rahasia123", nim: "{{nimBaru}}" },
  test: `ST(201); pm.test("role mahasiswa, tanpa password", () => { pm.expect(J().data.role).to.eql("mahasiswa"); pm.expect(J().data).to.not.have.property("password"); });` });
t("API-03", "Register dengan role admin (diabaikan)", "POST", "/auth/register", {
  pre: `pm.environment.set("email2", "coba" + Date.now() + "@perpus.test");`,
  body: { nama: "Coba Admin", email: "{{email2}}", password: "rahasia123", role: "admin" },
  test: `ST(201); pm.test("role tetap mahasiswa", () => pm.expect(J().data.role).to.eql("mahasiswa"));` });
t("API-04", "Register email sudah ada", "POST", "/auth/register", {
  body: { nama: "Tester Uji", email: "{{emailBaru}}", password: "rahasia123" },
  test: `ST(409); pm.test("pesan menyebut email", () => pm.expect(J().message).to.include("Email"));` });
t("API-05", "Register password < 8 karakter", "POST", "/auth/register", {
  body: { nama: "Budi Santoso", email: "budi.pendek@perpus.test", password: "123" },
  test: `ST(400); pm.test("errors per field", () => pm.expect(J().errors.map(e => e.field)).to.include("password"));` });
t("API-06", "Login kredensial benar", "POST", "/auth/login", {
  body: { email: "{{adminEmail}}", password: "{{adminPassword}}" },
  test: `ST(200); pm.test("ada token & anggota (tanpa password)", () => { pm.expect(J().data.token).to.be.a("string"); pm.expect(J().data.anggota.role).to.eql("admin"); pm.expect(J().data.anggota).to.not.have.property("password"); });
pm.environment.set("tokenAdmin", J().data.token);
pm.sendRequest({ url: base() + "/auth/login", method: "POST", header: { "Content-Type": "application/json" }, body: { mode: "raw", raw: JSON.stringify({ email: "mahasiswa1@perpus.test", password: "Mahasiswa123" }) } }, (e, r) => { pm.environment.set("tokenMahasiswa", r.json().data.token); });` });
t("API-07", "Login password salah", "POST", "/auth/login", {
  body: { email: "{{adminEmail}}", password: "salahsalah" },
  test: `ST(401); pm.environment.set("pesanLoginSalah", J().message); pm.test("pesan generik", () => pm.expect(J().message).to.eql("Email atau password salah"));` });
t("API-08", "Login email tidak terdaftar", "POST", "/auth/login", {
  body: { email: "tidakada@perpus.test", password: "salahsalah" },
  test: `ST(401); pm.test("pesan sama dengan API-07", () => pm.expect(J().message).to.eql(pm.environment.get("pesanLoginSalah")));` });
t("API-09", "GET /auth/me token valid", "GET", "/auth/me", { auth: tok("tokenAdmin"), test: `ST(200); pm.test("data pengguna", () => pm.expect(J().data.email).to.eql(pm.environment.get("adminEmail")));` });
t("API-10", "GET /auth/me tanpa token", "GET", "/auth/me", { test: `ST(401); OK(false);` });
t("API-11", "GET /auth/me token rusak", "GET", "/auth/me", { auth: "abc.def.ghi", test: `ST(401); OK(false);` });

// ===== B =====
folder("B. Buku");
t("API-12", "GET /buku tanpa token", "GET", "/buku", { test: `ST(200); pm.test("array buku + meta", () => { pm.expect(J().data).to.be.an("array").that.is.not.empty; pm.expect(J().meta.total).to.be.at.least(20); });` });
t("API-13", "GET /buku?q=rest", "GET", "/buku?q=rest", { test: `ST(200); pm.test("hanya yang cocok", () => { pm.expect(J().data.length).to.be.at.least(1); J().data.forEach(b => pm.expect((b.judul + b.penulis + b.isbn).toLowerCase()).to.include("rest")); });` });
t("API-14", "GET /buku?kategori=Jaringan", "GET", "/buku?kategori=Jaringan", { test: `ST(200); pm.test("hanya kategori Jaringan", () => { pm.expect(J().data.length).to.eql(3); J().data.forEach(b => pm.expect(b.kategori).to.eql("Jaringan")); });` });
t("API-15", "GET /buku/1", "GET", "/buku/1", { test: `ST(200); pm.test("id 1", () => pm.expect(J().data.id).to.eql(1));` });
t("API-16", "GET /buku/9999", "GET", "/buku/9999", { test: `ST(404); OK(false);` });
t("API-17", "GET /buku/abc", "GET", "/buku/abc", { test: `ST(400); pm.test("ada errors", () => pm.expect(J().errors).to.be.an("array"));` });
t("API-18", "POST /buku admin valid", "POST", "/buku", {
  auth: tok("tokenAdmin"), pre: `pm.environment.set("isbnBaru", "978-0-" + String(Date.now()).slice(-8));`,
  body: { judul: "Buku Uji API", penulis: "Penguji", isbn: "{{isbnBaru}}", kategori: "Uji", stok: 2 },
  test: `ST(201); pm.environment.set("bukuId", J().data.id); pm.test("id terbentuk", () => pm.expect(J().data.id).to.be.a("number"));` });
t("API-19", "POST /buku field kosong", "POST", "/buku", { auth: tok("tokenAdmin"), body: {}, test: `ST(400); pm.test("errors >= 3", () => pm.expect(J().errors.length).to.be.at.least(3));` });
t("API-20", "POST /buku stok negatif", "POST", "/buku", { auth: tok("tokenAdmin"), body: { judul: "X", penulis: "Y", isbn: "978-neg", stok: -5 }, test: `ST(400); pm.test("error di field stok", () => pm.expect(J().errors.map(e => e.field)).to.include("stok"));` });
t("API-21", "POST /buku ISBN duplikat", "POST", "/buku", { auth: tok("tokenAdmin"), body: { judul: "Dup", penulis: "Y", isbn: "{{isbnBaru}}", stok: 1 }, test: `ST(409); pm.test("pesan ISBN", () => pm.expect(J().message).to.include("ISBN"));` });
t("API-22", "POST /buku token mahasiswa", "POST", "/buku", { auth: tok("tokenMahasiswa"), body: { judul: "Dup", penulis: "Y", isbn: "978-x-1", stok: 1 }, test: `ST(403); OK(false);` });
t("API-23", "POST /buku tanpa token", "POST", "/buku", { body: { judul: "Dup", penulis: "Y", isbn: "978-x-2", stok: 1 }, test: `ST(401); OK(false);` });
t("API-24", "PUT /buku/:id admin valid", "PUT", "/buku/{{bukuId}}", { auth: tok("tokenAdmin"), body: { judul: "Buku Uji API (Revisi)", penulis: "Penguji", isbn: "{{isbnBaru}}", kategori: "Uji", stok: 4 }, test: `ST(200); pm.test("data berubah", () => { pm.expect(J().data.judul).to.eql("Buku Uji API (Revisi)"); pm.expect(J().data.stok).to.eql(4); });` });
t("API-25", "PUT /buku/9999", "PUT", "/buku/9999", { auth: tok("tokenAdmin"), body: { judul: "X", penulis: "Y", isbn: "978-x-3", stok: 1 }, test: `ST(404); OK(false);` });
t("API-26", "DELETE /buku/:id tanpa riwayat", "DELETE", "/buku/{{bukuId}}", { auth: tok("tokenAdmin"), test: `ST(200); OK(true); pm.test("balasan JSON (bukan 204)", () => pm.expect(J()).to.have.property("success"));
pm.sendRequest({ url: base() + "/buku/" + pm.environment.get("bukuId"), method: "GET" }, (e, r) => pm.test("GET sesudah hapus = 404", () => pm.expect(r.code).to.eql(404)));` });
t("API-27", "DELETE /buku/1 (punya riwayat)", "DELETE", "/buku/1", { auth: tok("tokenAdmin"), test: `ST(409); OK(false);` });
t("API-28", "DELETE /buku/2 token mahasiswa", "DELETE", "/buku/2", { auth: tok("tokenMahasiswa"), test: `ST(403); OK(false);` });

// ===== C =====
folder("C. Anggota");
t("API-29", "GET /anggota admin", "GET", "/anggota", { auth: tok("tokenAdmin"), test: `ST(200); pm.test("tanpa field password/hash", () => { pm.expect(pm.response.text()).to.not.include("password"); pm.expect(pm.response.text()).to.not.match(/\\$2[aby]\\$/); });` });
t("API-30", "GET /anggota mahasiswa", "GET", "/anggota", { auth: tok("tokenMahasiswa"), test: `ST(403); OK(false);` });
t("API-31", "POST /anggota admin valid", "POST", "/anggota", {
  auth: tok("tokenAdmin"), pre: `pm.environment.set("emailAnggota", "baru" + Date.now() + "@perpus.test");`,
  body: { nama: "Anggota Baru Uji", email: "{{emailAnggota}}", password: "rahasia123", nim: null },
  test: `ST(201); pm.environment.set("anggotaId", J().data.id); pm.test("tanpa password", () => pm.expect(J().data).to.not.have.property("password"));` });
t("API-32", "PUT /anggota/:id", "PUT", "/anggota/{{anggotaId}}", { auth: tok("tokenAdmin"), body: { nama: "Anggota Uji Diubah", email: "{{emailAnggota}}", nim: "1462400999", role: "mahasiswa" }, test: `ST(200); pm.test("nama berubah", () => pm.expect(J().data.nama).to.eql("Anggota Uji Diubah"));` });
t("API-33", "DELETE /anggota/2 (pinjaman aktif)", "DELETE", "/anggota/2", { auth: tok("tokenAdmin"), test: `ST(409); OK(false);` });
t("API-34", "DELETE /anggota/:id (tanpa pinjaman)", "DELETE", "/anggota/{{anggotaId}}", { auth: tok("tokenAdmin"), test: `ST(200); OK(true);` });

// ===== D =====
folder("D. Peminjaman dan Stok");
t("API-35", "POST /peminjaman valid (stok -1)", "POST", "/peminjaman", {
  auth: tok("tokenAdmin"), pre: `stok(3, v => pm.environment.set("stokAwal35", v));`,
  body: { anggotaId: 6, bukuId: 3 },
  test: `ST(201); pm.environment.set("peminjamanId", J().data.id);
pm.test("jatuh tempo = pinjam + 7 hari", () => pm.expect((new Date(J().data.tanggalJatuhTempo) - new Date(J().data.tanggalPinjam)) / 86400000).to.eql(7));
stok(3, v => pm.test("stok berkurang 1", () => pm.expect(v).to.eql(Number(pm.environment.get("stokAwal35")) - 1)));` });
t("API-36", "POST /peminjaman anggota tidak ada", "POST", "/peminjaman", { auth: tok("tokenAdmin"), body: { anggotaId: 9999, bukuId: 3 }, test: `ST(404); OK(false);` });
t("API-37", "POST /peminjaman buku tidak ada", "POST", "/peminjaman", { auth: tok("tokenAdmin"), body: { anggotaId: 6, bukuId: 9999 }, test: `ST(404); OK(false);` });
t("API-38", "POST /peminjaman stok 0", "POST", "/peminjaman", {
  auth: tok("tokenAdmin"), pre: `stok(9, v => pm.environment.set("stok38", v));`, body: { anggotaId: 3, bukuId: 9 },
  test: `ST(400); stok(9, v => pm.test("stok tidak berubah (0)", () => { pm.expect(v).to.eql(0); pm.expect(v).to.eql(Number(pm.environment.get("stok38"))); }));` });
t("API-39", "POST /peminjaman pinjaman aktif sudah 3", "POST", "/peminjaman", {
  auth: tok("tokenAdmin"),
  pre: `kirim("POST", "/peminjaman", pm.environment.get("tokenAdmin"), { anggotaId: 6, bukuId: 4 }, () => kirim("POST", "/peminjaman", pm.environment.get("tokenAdmin"), { anggotaId: 6, bukuId: 7 }, () => stok(8, v => pm.environment.set("stok39", v))));`,
  body: { anggotaId: 6, bukuId: 8 },
  test: `ST(400); pm.test("pesan batas", () => pm.expect(J().message).to.match(/batas|maksimal/i)); stok(8, v => pm.test("stok tidak berubah", () => pm.expect(v).to.eql(Number(pm.environment.get("stok39")))));` });
t("API-40", "POST /peminjaman buku sama masih aktif", "POST", "/peminjaman", { auth: tok("tokenAdmin"), body: { anggotaId: 5, bukuId: 13 }, test: `ST(400); pm.test("pesan buku sama", () => pm.expect(J().message).to.match(/sama/i));` });
t("API-41", "POST /peminjaman token mahasiswa", "POST", "/peminjaman", { auth: tok("tokenMahasiswa"), body: { anggotaId: 2, bukuId: 5 }, test: `ST(403); OK(false);` });
t("API-42", "PUT /peminjaman/:id pengembalian valid (stok +1)", "PUT", "/peminjaman/{{peminjamanId}}", {
  auth: tok("tokenAdmin"), pre: `stok(3, v => pm.environment.set("stok42", v));`, body: {},
  test: `ST(200); pm.test("status dikembalikan", () => { pm.expect(J().data.status).to.eql("dikembalikan"); pm.expect(J().data.tanggalKembali).to.be.a("string"); });
stok(3, v => pm.test("stok bertambah 1", () => { pm.expect(v).to.eql(Number(pm.environment.get("stok42")) + 1); pm.environment.set("stokSesudah42", v); }));` });
t("API-43", "PUT /peminjaman/:id sudah dikembalikan", "PUT", "/peminjaman/{{peminjamanId}}", {
  auth: tok("tokenAdmin"), body: {},
  test: `ST(400); pm.test("pesan sudah dikembalikan", () => pm.expect(J().message).to.match(/sudah dikembalikan/i)); stok(3, v => pm.test("stok TIDAK naik lagi", () => pm.expect(v).to.eql(Number(pm.environment.get("stokSesudah42")))));` });
t("API-44", "PUT /peminjaman/5 terlambat (denda)", "PUT", "/peminjaman/5", {
  auth: tok("tokenAdmin"),
  pre: `pm.sendRequest({ url: base() + "/peminjaman/5", method: "GET", header: { Authorization: "Bearer " + pm.environment.get("tokenAdmin") } }, (e, r) => { const jt = r.json().data.tanggalJatuhTempo; pm.environment.set("terlambat44", String(r.json().data.terlambat)); pm.environment.set("tglKembali44", new Date(new Date(jt).getTime() + 3 * 86400000).toISOString().slice(0, 10)); });`,
  body: { tanggalKembali: "{{tglKembali44}}" },
  test: `ST(200); pm.test("tercatat terlambat sebelum dikembalikan", () => pm.expect(pm.environment.get("terlambat44")).to.eql("true")); pm.test("denda 3 hari = Rp3000", () => pm.expect(J().data.denda).to.eql(3000));` });
t("API-45", "GET /peminjaman admin", "GET", "/peminjaman", { auth: tok("tokenAdmin"), test: `ST(200); pm.test("semua peminjaman + relasi + terlambat", () => { pm.expect(J().data.length).to.be.at.least(5); pm.expect(J().data[0].anggota.nama).to.be.a("string"); pm.expect(J().data[0].buku.judul).to.be.a("string"); pm.expect(J().data[0]).to.have.property("terlambat"); });` });
t("API-46", "GET /peminjaman mahasiswa (hanya miliknya)", "GET", "/peminjaman?anggotaId=3", { auth: tok("tokenMahasiswa"), test: `ST(200); pm.test("semua milik anggota 2 (query anggotaId diabaikan)", () => { pm.expect(J().data.length).to.be.at.least(1); J().data.forEach(p => pm.expect(p.anggotaId).to.eql(2)); });` });
t("API-47", "GET /peminjaman/2 milik orang lain", "GET", "/peminjaman/2", { auth: tok("tokenMahasiswa"), test: `ST(403); OK(false);` });

// ===== E =====
folder("E. Keamanan dan Penanganan Error");
t("API-48", "SQL Injection pada q", "GET", "/buku?q=%27%20OR%20%271%27%3D%271", { test: `ST(200); pm.test("tidak error SQL, hasil kosong", () => pm.expect(J().data).to.have.lengthOf(0)); pm.sendRequest({ url: base() + "/buku", method: "GET" }, (e, r) => pm.test("tabel buku utuh", () => pm.expect(r.json().meta.total).to.be.at.least(20)));` });
t("API-49", "Body JSON rusak", "POST", "/auth/login", { raw: '{"email": "a@b.c", "password": ', test: `ST(400); OK(false); pm.test("balasan JSON, bukan HTML", () => pm.expect(pm.response.text()).to.not.include("<html"));` });
t("API-50", "Rute tidak ada", "GET", "/tidak-ada", { test: `ST(404); OK(false);` });
t("API-51", "Origin tidak diizinkan (CORS)", "GET", "/buku", {
  headers: [{ key: "Origin", value: "http://evil.example" }],
  test: `ST(200); pm.test("tanpa header Access-Control-Allow-Origin", () => pm.expect(pm.response.headers.has("Access-Control-Allow-Origin")).to.eql(false));
pm.sendRequest({ url: base() + "/buku", method: "GET", header: { Origin: "http://localhost:5173" } }, (e, r) => pm.test("origin sah diizinkan", () => pm.expect(r.headers.get("Access-Control-Allow-Origin")).to.eql("http://localhost:5173")));` });
t("API-52", "Galat tak terduga (500 generik) [manual]", "GET", "/buku", {
  test: `// Uji manual: hentikan PostgreSQL lalu kirim permintaan ini. Bila DB hidup, uji dilewati.
if (pm.response.code === 500) { pm.test("500 pesan generik, tanpa stack trace", () => { pm.expect(J().success).to.eql(false); pm.expect(J().message).to.eql("Terjadi kesalahan pada server"); pm.expect(pm.response.text()).to.not.match(/at .*\\.(ts|js)|stack|node_modules/); }); } else { pm.test.skip("DB hidup: hentikan PostgreSQL untuk memicu 500"); }` });
t("API-53", "Log tiap permintaan [lihat konsol server]", "GET", "/health", { test: `ST(200); // Bukti: baris log "[waktu] GET /api/health 200 Xms" tampil di terminal server.` });

const koleksi = {
  info: { name: "Perpustakaan Universitas API", description: "53 kasus uji docs/04. Jalankan seed dulu (npm run seed). Isi adminPassword di environment.", schema: "https://schema.getpostman.com/json/collection/v2.1.0/collection.json" },
  item: folders,
};
const env = {
  name: "Perpustakaan (lokal)",
  values: [
    { key: "baseUrl", value: "http://localhost:3000/api", enabled: true },
    { key: "adminEmail", value: "admin@perpus.test", enabled: true },
    { key: "adminPassword", value: "ISI_PASSWORD_ADMIN_DARI_ENV", enabled: true },
    ...["tokenAdmin", "tokenMahasiswa", "bukuId", "anggotaId", "peminjamanId"].map((k) => ({ key: k, value: "", enabled: true })),
  ],
  _postman_variable_scope: "environment",
};
fs.writeFileSync("postman/Perpustakaan.postman_collection.json", JSON.stringify(koleksi, null, 2));
fs.writeFileSync("postman/Perpustakaan.postman_environment.json", JSON.stringify(env, null, 2));
console.log("Koleksi dibuat:", folders.reduce((n, f) => n + f.item.length, 0), "kasus");

// Membangkitkan koleksi + environment Postman dari daftar 53 kasus (docs/04).
// Pakai: node scripts/buat-koleksi-postman.mjs
import fs from "node:fs";

const PRE = `const J = () => { try { return pm.response.json(); } catch (e) { return {}; } };
const base = () => pm.environment.get("baseUrl");
const stok = (id, cb) => pm.sendRequest({ url: base() + "/buku/" + id, method: "GET" }, (e, r) => cb(r.json().data.stok));
const kirim = (metode, path, token, body, cb) => pm.sendRequest({ url: base() + path, method: metode, header: { "Content-Type": "application/json", Authorization: "Bearer " + token }, body: { mode: "raw", raw: JSON.stringify(body || {}) } }, (e, r) => cb(r));
const ST = (n) => pm.test("Status " + n, () => pm.response.to.have.status(n));
const OK = (v) => pm.test("success = " + v, () => pm.expect(J().success).to.eql(v));`;

const A = "{{tokenAdmin}}", M = "{{tokenMahasiswa}}";
const folders = [];
let cur;
const folder = (nama) => { cur = { name: nama, item: [] }; folders.push(cur); };
function t(id, nama, metode, path, { auth, body, raw, headers = [], pre = "", test }) {
  const header = [...headers];
  if (auth) header.push({ key: "Authorization", value: `Bearer ${auth}` });
  if (body !== undefined || raw !== undefined) header.push({ key: "Content-Type", value: "application/json" });
  const request = { method: metode, header, url: `{{baseUrl}}${path}` };
  if (body !== undefined || raw !== undefined) request.body = { mode: "raw", raw: raw ?? JSON.stringify(body, null, 2), options: { raw: { language: "json" } } };
  const event = [];
  if (pre) event.push({ listen: "prerequest", script: { type: "text/javascript", exec: (PRE + "\n" + pre).split("\n") } });
  event.push({ listen: "test", script: { type: "text/javascript", exec: (PRE + "\n" + test).split("\n") } });
  cur.item.push({ name: `${id} · ${nama}`, event, request });
}
const tok = (v) => `{{${v}}}`;

// ===== A =====
folder("A. Sistem dan Autentikasi");
t("API-01", "GET /health", "GET", "/health", { test: `ST(200); OK(true);` });
t("API-02", "Register data valid", "POST", "/auth/register", {
  pre: `pm.environment.set("emailBaru", "tester" + Date.now() + "@perpus.test"); pm.environment.set("nimBaru", String(Date.now()).slice(-10));`,
  body: { nama: "Tester Uji", email: "{{emailBaru}}", password: "rahasia123", nim: "{{nimBaru}}" },
  test: `ST(201); pm.test("role mahasiswa, tanpa password", () => { pm.expect(J().data.role).to.eql("mahasiswa"); pm.expect(J().data).to.not.have.property("password"); });` });
t("API-03", "Register dengan role admin (diabaikan)", "POST", "/auth/register", {
  pre: `pm.environment.set("email2", "coba" + Date.now() + "@perpus.test");`,
  body: { nama: "Coba Admin", email: "{{email2}}", password: "rahasia123", role: "admin" },
  test: `ST(201); pm.test("role tetap mahasiswa", () => pm.expect(J().data.role).to.eql("mahasiswa"));` });
t("API-04", "Register email sudah ada", "POST", "/auth/register", {
  body: { nama: "Tester Uji", email: "{{emailBaru}}", password: "rahasia123" },
  test: `ST(409); pm.test("pesan menyebut email", () => pm.expect(J().message).to.include("Email"));` });
t("API-05", "Register password < 8 karakter", "POST", "/auth/register", {
  body: { nama: "Budi Santoso", email: "budi.pendek@perpus.test", password: "123" },
  test: `ST(400); pm.test("errors per field", () => pm.expect(J().errors.map(e => e.field)).to.include("password"));` });
t("API-06", "Login kredensial benar", "POST", "/auth/login", {
  body: { email: "{{adminEmail}}", password: "{{adminPassword}}" },
  test: `ST(200); pm.test("ada token & anggota (tanpa password)", () => { pm.expect(J().data.token).to.be.a("string"); pm.expect(J().data.anggota.role).to.eql("admin"); pm.expect(J().data.anggota).to.not.have.property("password"); });
pm.environment.set("tokenAdmin", J().data.token);
pm.sendRequest({ url: base() + "/auth/login", method: "POST", header: { "Content-Type": "application/json" }, body: { mode: "raw", raw: JSON.stringify({ email: "mahasiswa1@perpus.test", password: "Mahasiswa123" }) } }, (e, r) => { pm.environment.set("tokenMahasiswa", r.json().data.token); });` });
t("API-07", "Login password salah", "POST", "/auth/login", {
  body: { email: "{{adminEmail}}", password: "salahsalah" },
  test: `ST(401); pm.environment.set("pesanLoginSalah", J().message); pm.test("pesan generik", () => pm.expect(J().message).to.eql("Email atau password salah"));` });
t("API-08", "Login email tidak terdaftar", "POST", "/auth/login", {
  body: { email: "tidakada@perpus.test", password: "salahsalah" },
  test: `ST(401); pm.test("pesan sama dengan API-07", () => pm.expect(J().message).to.eql(pm.environment.get("pesanLoginSalah")));` });
t("API-09", "GET /auth/me token valid", "GET", "/auth/me", { auth: tok("tokenAdmin"), test: `ST(200); pm.test("data pengguna", () => pm.expect(J().data.email).to.eql(pm.environment.get("adminEmail")));` });
t("API-10", "GET /auth/me tanpa token", "GET", "/auth/me", { test: `ST(401); OK(false);` });
t("API-11", "GET /auth/me token rusak", "GET", "/auth/me", { auth: "abc.def.ghi", test: `ST(401); OK(false);` });

// ===== B =====
folder("B. Buku");
t("API-12", "GET /buku tanpa token", "GET", "/buku", { test: `ST(200); pm.test("array buku + meta", () => { pm.expect(J().data).to.be.an("array").that.is.not.empty; pm.expect(J().meta.total).to.be.at.least(20); });` });
t("API-13", "GET /buku?q=rest", "GET", "/buku?q=rest", { test: `ST(200); pm.test("hanya yang cocok", () => { pm.expect(J().data.length).to.be.at.least(1); J().data.forEach(b => pm.expect((b.judul + b.penulis + b.isbn).toLowerCase()).to.include("rest")); });` });
t("API-14", "GET /buku?kategori=Jaringan", "GET", "/buku?kategori=Jaringan", { test: `ST(200); pm.test("hanya kategori Jaringan", () => { pm.expect(J().data.length).to.eql(3); J().data.forEach(b => pm.expect(b.kategori).to.eql("Jaringan")); });` });
t("API-15", "GET /buku/1", "GET", "/buku/1", { test: `ST(200); pm.test("id 1", () => pm.expect(J().data.id).to.eql(1));` });
t("API-16", "GET /buku/9999", "GET", "/buku/9999", { test: `ST(404); OK(false);` });
t("API-17", "GET /buku/abc", "GET", "/buku/abc", { test: `ST(400); pm.test("ada errors", () => pm.expect(J().errors).to.be.an("array"));` });
t("API-18", "POST /buku admin valid", "POST", "/buku", {
  auth: tok("tokenAdmin"), pre: `pm.environment.set("isbnBaru", "978-0-" + String(Date.now()).slice(-8));`,
  body: { judul: "Buku Uji API", penulis: "Penguji", isbn: "{{isbnBaru}}", kategori: "Uji", stok: 2 },
  test: `ST(201); pm.environment.set("bukuId", J().data.id); pm.test("id terbentuk", () => pm.expect(J().data.id).to.be.a("number"));` });
t("API-19", "POST /buku field kosong", "POST", "/buku", { auth: tok("tokenAdmin"), body: {}, test: `ST(400); pm.test("errors >= 3", () => pm.expect(J().errors.length).to.be.at.least(3));` });
t("API-20", "POST /buku stok negatif", "POST", "/buku", { auth: tok("tokenAdmin"), body: { judul: "X", penulis: "Y", isbn: "978-neg", stok: -5 }, test: `ST(400); pm.test("error di field stok", () => pm.expect(J().errors.map(e => e.field)).to.include("stok"));` });
t("API-21", "POST /buku ISBN duplikat", "POST", "/buku", { auth: tok("tokenAdmin"), body: { judul: "Dup", penulis: "Y", isbn: "{{isbnBaru}}", stok: 1 }, test: `ST(409); pm.test("pesan ISBN", () => pm.expect(J().message).to.include("ISBN"));` });
t("API-22", "POST /buku token mahasiswa", "POST", "/buku", { auth: tok("tokenMahasiswa"), body: { judul: "Dup", penulis: "Y", isbn: "978-x-1", stok: 1 }, test: `ST(403); OK(false);` });
t("API-23", "POST /buku tanpa token", "POST", "/buku", { body: { judul: "Dup", penulis: "Y", isbn: "978-x-2", stok: 1 }, test: `ST(401); OK(false);` });
t("API-24", "PUT /buku/:id admin valid", "PUT", "/buku/{{bukuId}}", { auth: tok("tokenAdmin"), body: { judul: "Buku Uji API (Revisi)", penulis: "Penguji", isbn: "{{isbnBaru}}", kategori: "Uji", stok: 4 }, test: `ST(200); pm.test("data berubah", () => { pm.expect(J().data.judul).to.eql("Buku Uji API (Revisi)"); pm.expect(J().data.stok).to.eql(4); });` });
t("API-25", "PUT /buku/9999", "PUT", "/buku/9999", { auth: tok("tokenAdmin"), body: { judul: "X", penulis: "Y", isbn: "978-x-3", stok: 1 }, test: `ST(404); OK(false);` });
t("API-26", "DELETE /buku/:id tanpa riwayat", "DELETE", "/buku/{{bukuId}}", { auth: tok("tokenAdmin"), test: `ST(200); OK(true); pm.test("balasan JSON (bukan 204)", () => pm.expect(J()).to.have.property("success"));
pm.sendRequest({ url: base() + "/buku/" + pm.environment.get("bukuId"), method: "GET" }, (e, r) => pm.test("GET sesudah hapus = 404", () => pm.expect(r.code).to.eql(404)));` });
t("API-27", "DELETE /buku/1 (punya riwayat)", "DELETE", "/buku/1", { auth: tok("tokenAdmin"), test: `ST(409); OK(false);` });
t("API-28", "DELETE /buku/2 token mahasiswa", "DELETE", "/buku/2", { auth: tok("tokenMahasiswa"), test: `ST(403); OK(false);` });

// ===== C =====
folder("C. Anggota");
t("API-29", "GET /anggota admin", "GET", "/anggota", { auth: tok("tokenAdmin"), test: `ST(200); pm.test("tanpa field password/hash", () => { pm.expect(pm.response.text()).to.not.include("password"); pm.expect(pm.response.text()).to.not.match(/\\$2[aby]\\$/); });` });
t("API-30", "GET /anggota mahasiswa", "GET", "/anggota", { auth: tok("tokenMahasiswa"), test: `ST(403); OK(false);` });
t("API-31", "POST /anggota admin valid", "POST", "/anggota", {
  auth: tok("tokenAdmin"), pre: `pm.environment.set("emailAnggota", "baru" + Date.now() + "@perpus.test");`,
  body: { nama: "Anggota Baru Uji", email: "{{emailAnggota}}", password: "rahasia123", nim: null },
  test: `ST(201); pm.environment.set("anggotaId", J().data.id); pm.test("tanpa password", () => pm.expect(J().data).to.not.have.property("password"));` });
t("API-32", "PUT /anggota/:id", "PUT", "/anggota/{{anggotaId}}", { auth: tok("tokenAdmin"), body: { nama: "Anggota Uji Diubah", email: "{{emailAnggota}}", nim: "1462400999", role: "mahasiswa" }, test: `ST(200); pm.test("nama berubah", () => pm.expect(J().data.nama).to.eql("Anggota Uji Diubah"));` });
t("API-33", "DELETE /anggota/2 (pinjaman aktif)", "DELETE", "/anggota/2", { auth: tok("tokenAdmin"), test: `ST(409); OK(false);` });
t("API-34", "DELETE /anggota/:id (tanpa pinjaman)", "DELETE", "/anggota/{{anggotaId}}", { auth: tok("tokenAdmin"), test: `ST(200); OK(true);` });

// ===== D =====
folder("D. Peminjaman dan Stok");
t("API-35", "POST /peminjaman valid (stok -1)", "POST", "/peminjaman", {
  auth: tok("tokenAdmin"), pre: `stok(3, v => pm.environment.set("stokAwal35", v));`,
  body: { anggotaId: 6, bukuId: 3 },
  test: `ST(201); pm.environment.set("peminjamanId", J().data.id);
pm.test("jatuh tempo = pinjam + 7 hari", () => pm.expect((new Date(J().data.tanggalJatuhTempo) - new Date(J().data.tanggalPinjam)) / 86400000).to.eql(7));
stok(3, v => pm.test("stok berkurang 1", () => pm.expect(v).to.eql(Number(pm.environment.get("stokAwal35")) - 1)));` });
t("API-36", "POST /peminjaman anggota tidak ada", "POST", "/peminjaman", { auth: tok("tokenAdmin"), body: { anggotaId: 9999, bukuId: 3 }, test: `ST(404); OK(false);` });
t("API-37", "POST /peminjaman buku tidak ada", "POST", "/peminjaman", { auth: tok("tokenAdmin"), body: { anggotaId: 6, bukuId: 9999 }, test: `ST(404); OK(false);` });
t("API-38", "POST /peminjaman stok 0", "POST", "/peminjaman", {
  auth: tok("tokenAdmin"), pre: `stok(9, v => pm.environment.set("stok38", v));`, body: { anggotaId: 3, bukuId: 9 },
  test: `ST(400); stok(9, v => pm.test("stok tidak berubah (0)", () => { pm.expect(v).to.eql(0); pm.expect(v).to.eql(Number(pm.environment.get("stok38"))); }));` });
t("API-39", "POST /peminjaman pinjaman aktif sudah 3", "POST", "/peminjaman", {
  auth: tok("tokenAdmin"),
  pre: `kirim("POST", "/peminjaman", pm.environment.get("tokenAdmin"), { anggotaId: 6, bukuId: 4 }, () => kirim("POST", "/peminjaman", pm.environment.get("tokenAdmin"), { anggotaId: 6, bukuId: 7 }, () => stok(8, v => pm.environment.set("stok39", v))));`,
  body: { anggotaId: 6, bukuId: 8 },
  test: `ST(400); pm.test("pesan batas", () => pm.expect(J().message).to.match(/batas|maksimal/i)); stok(8, v => pm.test("stok tidak berubah", () => pm.expect(v).to.eql(Number(pm.environment.get("stok39")))));` });
t("API-40", "POST /peminjaman buku sama masih aktif", "POST", "/peminjaman", { auth: tok("tokenAdmin"), body: { anggotaId: 5, bukuId: 13 }, test: `ST(400); pm.test("pesan buku sama", () => pm.expect(J().message).to.match(/sama/i));` });
t("API-41", "POST /peminjaman token mahasiswa", "POST", "/peminjaman", { auth: tok("tokenMahasiswa"), body: { anggotaId: 2, bukuId: 5 }, test: `ST(403); OK(false);` });
t("API-42", "PUT /peminjaman/:id pengembalian valid (stok +1)", "PUT", "/peminjaman/{{peminjamanId}}", {
  auth: tok("tokenAdmin"), pre: `stok(3, v => pm.environment.set("stok42", v));`, body: {},
  test: `ST(200); pm.test("status dikembalikan", () => { pm.expect(J().data.status).to.eql("dikembalikan"); pm.expect(J().data.tanggalKembali).to.be.a("string"); });
stok(3, v => pm.test("stok bertambah 1", () => { pm.expect(v).to.eql(Number(pm.environment.get("stok42")) + 1); pm.environment.set("stokSesudah42", v); }));` });
t("API-43", "PUT /peminjaman/:id sudah dikembalikan", "PUT", "/peminjaman/{{peminjamanId}}", {
  auth: tok("tokenAdmin"), body: {},
  test: `ST(400); pm.test("pesan sudah dikembalikan", () => pm.expect(J().message).to.match(/sudah dikembalikan/i)); stok(3, v => pm.test("stok TIDAK naik lagi", () => pm.expect(v).to.eql(Number(pm.environment.get("stokSesudah42")))));` });
t("API-44", "PUT /peminjaman/5 terlambat (denda)", "PUT", "/peminjaman/5", {
  auth: tok("tokenAdmin"),
  pre: `pm.sendRequest({ url: base() + "/peminjaman/5", method: "GET", header: { Authorization: "Bearer " + pm.environment.get("tokenAdmin") } }, (e, r) => { const jt = r.json().data.tanggalJatuhTempo; pm.environment.set("terlambat44", String(r.json().data.terlambat)); pm.environment.set("tglKembali44", new Date(new Date(jt).getTime() + 3 * 86400000).toISOString().slice(0, 10)); });`,
  body: { tanggalKembali: "{{tglKembali44}}" },
  test: `ST(200); pm.test("tercatat terlambat sebelum dikembalikan", () => pm.expect(pm.environment.get("terlambat44")).to.eql("true")); pm.test("denda 3 hari = Rp3000", () => pm.expect(J().data.denda).to.eql(3000));` });
t("API-45", "GET /peminjaman admin", "GET", "/peminjaman", { auth: tok("tokenAdmin"), test: `ST(200); pm.test("semua peminjaman + relasi + terlambat", () => { pm.expect(J().data.length).to.be.at.least(5); pm.expect(J().data[0].anggota.nama).to.be.a("string"); pm.expect(J().data[0].buku.judul).to.be.a("string"); pm.expect(J().data[0]).to.have.property("terlambat"); });` });
t("API-46", "GET /peminjaman mahasiswa (hanya miliknya)", "GET", "/peminjaman?anggotaId=3", { auth: tok("tokenMahasiswa"), test: `ST(200); pm.test("semua milik anggota 2 (query anggotaId diabaikan)", () => { pm.expect(J().data.length).to.be.at.least(1); J().data.forEach(p => pm.expect(p.anggotaId).to.eql(2)); });` });
t("API-47", "GET /peminjaman/2 milik orang lain", "GET", "/peminjaman/2", { auth: tok("tokenMahasiswa"), test: `ST(403); OK(false);` });

// ===== E =====
folder("E. Keamanan dan Penanganan Error");
t("API-48", "SQL Injection pada q", "GET", "/buku?q=%27%20OR%20%271%27%3D%271", { test: `ST(200); pm.test("tidak error SQL, hasil kosong", () => pm.expect(J().data).to.have.lengthOf(0)); pm.sendRequest({ url: base() + "/buku", method: "GET" }, (e, r) => pm.test("tabel buku utuh", () => pm.expect(r.json().meta.total).to.be.at.least(20)));` });
t("API-49", "Body JSON rusak", "POST", "/auth/login", { raw: '{"email": "a@b.c", "password": ', test: `ST(400); OK(false); pm.test("balasan JSON, bukan HTML", () => pm.expect(pm.response.text()).to.not.include("<html"));` });
t("API-50", "Rute tidak ada", "GET", "/tidak-ada", { test: `ST(404); OK(false);` });
t("API-51", "Origin tidak diizinkan (CORS)", "GET", "/buku", {
  headers: [{ key: "Origin", value: "http://evil.example" }],
  test: `ST(200); pm.test("tanpa header Access-Control-Allow-Origin", () => pm.expect(pm.response.headers.has("Access-Control-Allow-Origin")).to.eql(false));
pm.sendRequest({ url: base() + "/buku", method: "GET", header: { Origin: "http://localhost:5173" } }, (e, r) => pm.test("origin sah diizinkan", () => pm.expect(r.headers.get("Access-Control-Allow-Origin")).to.eql("http://localhost:5173")));` });
t("API-52", "Galat tak terduga (500 generik) [manual]", "GET", "/buku", {
  test: `// Uji manual: hentikan PostgreSQL lalu kirim permintaan ini. Bila DB hidup, uji dilewati.
if (pm.response.code === 500) { pm.test("500 pesan generik, tanpa stack trace", () => { pm.expect(J().success).to.eql(false); pm.expect(J().message).to.eql("Terjadi kesalahan pada server"); pm.expect(pm.response.text()).to.not.match(/at .*\\.(ts|js)|stack|node_modules/); }); } else { pm.test.skip("DB hidup: hentikan PostgreSQL untuk memicu 500"); }` });
t("API-53", "Log tiap permintaan [lihat konsol server]", "GET", "/health", { test: `ST(200); // Bukti: baris log "[waktu] GET /api/health 200 Xms" tampil di terminal server.` });

const koleksi = {
  info: { name: "Perpustakaan Universitas API", description: "53 kasus uji docs/04. Jalankan seed dulu (npm run seed). Isi adminPassword di environment.", schema: "https://schema.getpostman.com/json/collection/v2.1.0/collection.json" },
  item: folders,
};
const env = {
  name: "Perpustakaan (lokal)",
  values: [
    { key: "baseUrl", value: "http://localhost:3000/api", enabled: true },
    { key: "adminEmail", value: "admin@perpus.test", enabled: true },
    { key: "adminPassword", value: "ISI_PASSWORD_ADMIN_DARI_ENV", enabled: true },
    ...["tokenAdmin", "tokenMahasiswa", "bukuId", "anggotaId", "peminjamanId"].map((k) => ({ key: k, value: "", enabled: true })),
  ],
  _postman_variable_scope: "environment",
};
fs.writeFileSync("postman/Perpustakaan.postman_collection.json", JSON.stringify(koleksi, null, 2));
fs.writeFileSync("postman/Perpustakaan.postman_environment.json", JSON.stringify(env, null, 2));
console.log("Koleksi dibuat:", folders.reduce((n, f) => n + f.item.length, 0), "kasus");
