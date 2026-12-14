# Backend · Perpustakaan Universitas (Tugas 3)

REST API: Node.js + Express + TypeScript + PostgreSQL (TypeORM), validasi Zod, autentikasi bcryptjs + JWT.

> **Status:** Fase 1-4 selesai dan teruji (backend lengkap, seed, koleksi Postman, laporan uji di `docs/04`).

## Cara Menjalankan (sudah teruji)

Prasyarat: Node.js 22+, PostgreSQL berjalan dan database kosong bernama `perpustakaan` sudah dibuat (`CREATE DATABASE perpustakaan;`).

```bash
cd backend
npm install
cp .env.example .env      # lalu isi DB_PASSWORD, JWT_SECRET (>= 32 karakter), ADMIN_PASSWORD
npm run seed              # membuat tabel + data contoh (aman diulang; mengosongkan data)
npm run dev               # server di http://localhost:3000/api
```

Akun seed: admin = `ADMIN_EMAIL` / `ADMIN_PASSWORD` dari `.env`; mahasiswa = `mahasiswa1@perpus.test` s.d. `mahasiswa5@perpus.test` dengan password `Mahasiswa123` (khusus demo).

Uji dari ponsel: set `CORS_ALLOW_LAN=true` di `.env` (mengizinkan origin jaringan lokal: localhost, 192.168.x, 10.x, 172.16-31.x; biarkan `false` untuk produksi). Saat server menyala, log menampilkan alamat LAN yang dapat dipakai ponsel.

Produksi/demo build: `npm run build && npm start`.

## Pengujian

- Koleksi Postman (53 kasus): `postman/` (lihat `docs/04-laporan-pengujian-postman.md`). CLI: `npx newman run postman/Perpustakaan.postman_collection.json -e postman/Perpustakaan.postman_environment.json --env-var adminPassword=<password admin>`.
- Uji tambahan end-to-end: `JWT_SECRET=... ADMIN_PASSWORD=... node scripts/uji-api.mjs` (setelah `npm run seed` dan server hidup).
- Pembangkit koleksi: `node scripts/buat-koleksi-postman.mjs`.

## Perubahan Struktur

Berkas tambahan di luar kerangka awal: `scripts/uji-api.mjs`, `scripts/buat-koleksi-postman.mjs`. Express 5 dipakai, sehingga `utils/async-handler.ts` tidak diperlukan (galat async otomatis ditangkap error handler).

## Paket yang Direncanakan

| Jenis | Paket |
|---|---|
| Runtime | `express`, `typeorm`, `pg`, `reflect-metadata`, `zod`, `bcryptjs`, `jsonwebtoken`, `cors`, `dotenv` |
| Dev | `typescript`, `tsx` (atau `ts-node-dev`), `@types/express`, `@types/node`, `@types/bcryptjs`, `@types/jsonwebtoken`, `@types/cors` |

Catatan konfigurasi yang sering terlewat:

- TypeORM dengan dekorator butuh `experimentalDecorators` dan `emitDecoratorMetadata` di `tsconfig.json`, serta `strictPropertyInitialization: false` (atau tanda `!` pada properti entity).
- `import "reflect-metadata"` harus dimuat paling awal di `server.ts`.
- Kunci versi paket yang dipakai (terutama `zod` dan `typeorm`) agar perilaku sama saat demo.

## Variabel Lingkungan (`.env.example`)

| Variabel | Fungsi | Contoh |
|---|---|---|
| `PORT` | port server | `3000` |
| `DB_HOST` | host PostgreSQL | `localhost` |
| `DB_PORT` | port PostgreSQL | `5432` |
| `DB_USER` | pengguna database | `postgres` |
| `DB_PASSWORD` | kata sandi database | (isi sendiri) |
| `DB_NAME` | nama database | `perpustakaan` |
| `JWT_SECRET` | kunci penandatangan token (panjang dan acak) | (isi sendiri) |
| `JWT_EXPIRES_IN` | masa berlaku token | `1d` |
| `CORS_ORIGINS` | daftar origin dipisah koma | `http://localhost:5173,http://localhost` |
| `ADMIN_EMAIL` / `ADMIN_PASSWORD` | akun admin untuk seed | (isi sendiri) |

`.env` **tidak boleh** dikomit atau dikumpulkan. Hanya `.env.example`.

## Skrip yang Direncanakan

`dev` (jalankan dengan reload), `build` (kompilasi), `start` (jalankan hasil build), `seed` (isi data contoh).

## Peran Setiap File

| File | Peran |
|---|---|
| `src/server.ts` | memuat `reflect-metadata`, menginisialisasi DataSource, lalu menjalankan app. Listen di `0.0.0.0` agar terjangkau dari ponsel (mode LAN). |
| `src/app.ts` | merakit Express: CORS, `express.json` (limit dinaikkan untuk foto sampul), logger, rute `/api`, not-found, error handler |
| `src/config/env.ts` | membaca dan memvalidasi variabel lingkungan; gagal cepat bila ada yang hilang |
| `src/config/data-source.ts` | konfigurasi TypeORM (PostgreSQL, daftar entity, `synchronize` hanya untuk dev) |
| `src/entities/Anggota.ts` | Model anggota (role enum, `password` dengan `select: false`) |
| `src/entities/Buku.ts` | Model buku |
| `src/entities/Peminjaman.ts` | Model peminjaman + relasi ke anggota dan buku |
| `src/controllers/*.ts` | Controller per sumber daya; menerima request, memanggil validasi/service, membentuk respons |
| `src/services/peminjaman.service.ts` | logika stok dan aturan peminjaman dalam **transaksi** |
| `src/routes/index.ts` | menggabungkan semua rute di bawah `/api` |
| `src/routes/*.routes.ts` | definisi rute + penerapan `authMiddleware` dan `role('admin')` |
| `src/middlewares/logger.middleware.ts` | mencatat metode, path, status, durasi |
| `src/middlewares/auth.middleware.ts` | memverifikasi JWT, mengisi `req.user` |
| `src/middlewares/role.middleware.ts` | membatasi akses berdasarkan role (403) |
| `src/middlewares/validate.middleware.ts` | menjalankan skema Zod pada body/params/query |
| `src/middlewares/not-found.middleware.ts` | 404 dalam format envelope |
| `src/middlewares/error-handler.ts` | menerjemahkan `ZodError`, `HttpError`, galat basis data (mis. kode unik `23505` → 409), dan galat tak terduga (500 generik) |
| `src/schemas/*.ts` | skema Zod dengan pesan bahasa Indonesia |
| `src/utils/http-error.ts` | kelas galat dengan status HTTP |
| `src/utils/jwt.ts` | tanda tangan dan verifikasi token |
| `src/utils/response.ts` | pembantu envelope `{ success, data, message }` |
| `src/utils/tanggal.ts` | tanggal jatuh tempo, selisih hari, hitung denda |
| `src/seeds/seed.ts` | mengosongkan dan mengisi data contoh (idempoten) |
| `src/types/express.d.ts` | memperluas tipe `Request` dengan `user` |
| `postman/*.json` | koleksi dan environment Postman |

## Daftar Periksa Detail Implementasi

- [x] Password di-hash bcryptjs dan tidak pernah ikut di respons
- [x] Login mengembalikan pesan sama untuk email salah dan password salah
- [x] Registrasi mengabaikan `role` dari body
- [x] Peminjaman mahasiswa difilter dari id pada token, bukan dari input
- [x] Stok berubah hanya di server, dalam transaksi
- [x] DELETE membalas 200 + JSON (bukan 204)
- [x] Parameter `:id` divalidasi sebagai angka
- [x] Galat basis data unik/foreign key diterjemahkan ke 409, bukan 500
- [x] Tidak ada stack trace di respons produksi
- [x] Rute tidak dikenal dan JSON rusak tetap membalas envelope
- [x] `JWT_SECRET` tidak ditulis langsung di kode
