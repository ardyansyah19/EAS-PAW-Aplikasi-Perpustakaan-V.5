import "reflect-metadata";
import bcrypt from "bcryptjs";
import { AppDataSource } from "../config/data-source";
import { env } from "../config/env";
import { Anggota } from "../entities/Anggota";
import { Buku } from "../entities/Buku";
import { Peminjaman } from "../entities/Peminjaman";
import { hariIni, hitungDenda, hitungJatuhTempo, tambahHari } from "../utils/tanggal";

// Kata sandi mahasiswa contoh (khusus demo). Ganti setelah demo.
export const PASSWORD_MAHASISWA = "Mahasiswa123";

// [judul, penulis, isbn, kategori, stokAwal]. ISBN adalah data contoh.
const DAFTAR_BUKU: Array<[string, string, string, string, number]> = [
  ["Clean Code", "Robert C. Martin", "978-623-0001-01-1", "Pemrograman", 4],
  ["The Pragmatic Programmer", "Andrew Hunt, David Thomas", "978-623-0001-02-8", "Pemrograman", 3],
  ["Belajar JavaScript Modern", "Rina Wulandari", "978-623-0001-03-5", "Pemrograman", 5],
  ["Dasar REST dan Node.js", "Dimas Prakoso", "978-623-0001-04-2", "Pemrograman", 3],
  ["Pemrograman Web dengan Svelte", "Sari Anggraini", "978-623-0001-05-9", "Pemrograman", 2],
  ["Database System Concepts", "Abraham Silberschatz", "978-623-0002-01-8", "Basis Data", 3],
  ["Dasar-Dasar PostgreSQL", "Budi Hartono", "978-623-0002-02-5", "Basis Data", 4],
  ["Perancangan Basis Data Relasional", "Lestari Handayani", "978-623-0002-03-2", "Basis Data", 2],
  ["SQL untuk Pemula", "Agus Setiawan", "978-623-0002-04-9", "Basis Data", 0],
  ["Computer Networking: A Top-Down Approach", "James Kurose, Keith Ross", "978-623-0003-01-5", "Jaringan", 3],
  ["Manajemen Jaringan Komputer", "Hendra Wijaya", "978-623-0003-02-2", "Jaringan", 4],
  ["Keamanan Jaringan untuk Pemula", "Nita Kusuma", "978-623-0003-03-9", "Jaringan", 2],
  ["Artificial Intelligence: A Modern Approach", "Stuart Russell, Peter Norvig", "978-623-0004-01-2", "Kecerdasan Buatan", 3],
  ["Pengantar Machine Learning", "Fajar Nugroho", "978-623-0004-02-9", "Kecerdasan Buatan", 4],
  ["Pengolahan Citra Digital", "Maya Puspita", "978-623-0004-03-6", "Kecerdasan Buatan", 2],
  ["Data Mining: Konsep dan Teknik", "Rahmat Hidayat", "978-623-0004-04-3", "Kecerdasan Buatan", 0],
  ["Laskar Pelangi", "Andrea Hirata", "978-623-0005-01-9", "Sastra", 5],
  ["Bumi Manusia", "Pramoedya Ananta Toer", "978-623-0005-02-6", "Sastra", 3],
  ["Negeri 5 Menara", "Ahmad Fuadi", "978-623-0005-03-3", "Sastra", 4],
  ["Filosofi Teras", "Henry Manampiring", "978-623-0005-04-0", "Sastra", 3],
];

async function seed() {
  if (!env.adminEmail || env.adminPassword.length < 8) {
    throw new Error("ADMIN_EMAIL dan ADMIN_PASSWORD (min 8 karakter) wajib diisi di .env untuk seed");
  }
  await AppDataSource.initialize();

  await AppDataSource.transaction(async (m) => {
    // Idempoten: kosongkan lalu isi ulang
    await m.query('TRUNCATE TABLE "peminjaman", "buku", "anggota" RESTART IDENTITY CASCADE');

    // Anggota
    const hashAdmin = await bcrypt.hash(env.adminPassword, 10);
    const hashMhs = await bcrypt.hash(PASSWORD_MAHASISWA, 10);
    const admin = await m.save(m.create(Anggota, { nama: "Administrator Perpustakaan", email: env.adminEmail, password: hashAdmin, role: "admin", nim: null }));
    const namaMhs = ["Ahmad Fauzi", "Siti Nurhaliza", "Budi Santoso", "Dewi Lestari", "Rizky Pratama"];
    const mhs: Anggota[] = [];
    for (let i = 0; i < namaMhs.length; i++) {
      mhs.push(
        await m.save(
          m.create(Anggota, { nama: namaMhs[i], email: `mahasiswa${i + 1}@perpus.test`, password: hashMhs, role: "mahasiswa", nim: `146240010${i + 1}` }),
        ),
      );
    }

    // Buku (stok awal; dikurangi menurut pinjaman aktif di bawah)
    const buku: Buku[] = [];
    for (const [judul, penulis, isbn, kategori, stok] of DAFTAR_BUKU) {
      buku.push(await m.save(m.create(Buku, { judul, penulis, isbn, kategori, stok, sampul: null })));
    }

    // Peminjaman: 3 aktif tepat waktu, 1 dikembalikan, 1 aktif terlambat (tanggal relatif hari ini)
    const hari = hariIni();
    const rencana: Array<{ a: Anggota; b: Buku; mulai: string; kembali?: string }> = [
      { a: mhs[0], b: buku[0], mulai: tambahHari(hari, -2) },
      { a: mhs[1], b: buku[5], mulai: tambahHari(hari, -4) },
      { a: mhs[2], b: buku[9], mulai: tambahHari(hari, -1) },
      { a: mhs[0], b: buku[16], mulai: tambahHari(hari, -20), kembali: tambahHari(hari, -15) },
      { a: mhs[3], b: buku[12], mulai: tambahHari(hari, -14) }, // jatuh tempo 7 hari lalu => terlambat
    ];
    for (const r of rencana) {
      const jatuhTempo = hitungJatuhTempo(r.mulai);
      await m.save(
        m.create(Peminjaman, {
          anggotaId: r.a.id,
          bukuId: r.b.id,
          tanggalPinjam: r.mulai,
          tanggalJatuhTempo: jatuhTempo,
          tanggalKembali: r.kembali ?? null,
          status: r.kembali ? "dikembalikan" : "dipinjam",
          denda: r.kembali ? hitungDenda(jatuhTempo, r.kembali) : 0,
        }),
      );
      if (!r.kembali) {
        r.b.stok -= 1; // stok konsisten dengan pinjaman aktif
        await m.save(r.b);
      }
    }
    console.log(`[seed] admin id=${admin.id}`);
  });

  const [a, b, p] = await Promise.all([
    AppDataSource.getRepository(Anggota).count(),
    AppDataSource.getRepository(Buku).count(),
    AppDataSource.getRepository(Peminjaman).count(),
  ]);
  console.log(`[seed] selesai: ${a} anggota, ${b} buku, ${p} peminjaman`);
  console.log(`[seed] admin: ${env.adminEmail} | mahasiswa: mahasiswa1..5@perpus.test (password: ${PASSWORD_MAHASISWA})`);
  await AppDataSource.destroy();
}

seed().catch(async (e) => {
  console.error("[seed] GAGAL:", e.message);
  if (AppDataSource.isInitialized) await AppDataSource.destroy();
  process.exit(1);
});
