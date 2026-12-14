import { AppDataSource } from "../config/data-source";
import { Anggota } from "../entities/Anggota";
import { Buku } from "../entities/Buku";
import { Peminjaman } from "../entities/Peminjaman";
import { HttpError } from "../utils/http-error";
import { DENDA_PER_HARI, apakahTerlambat, hariIni, hitungDenda, hitungJatuhTempo, selisihHari } from "../utils/tanggal";

export const MAKS_PINJAMAN_AKTIF = 3;

// Bentuk respons: relasi ringkas + penanda turunan (terlambat, dendaBerjalan)
export function keDto(p: Peminjaman) {
  const terlambat = apakahTerlambat(p.status, p.tanggalJatuhTempo);
  return {
    id: p.id,
    anggotaId: p.anggotaId,
    bukuId: p.bukuId,
    anggota: p.anggota ? { id: p.anggota.id, nama: p.anggota.nama } : undefined,
    buku: p.buku ? { id: p.buku.id, judul: p.buku.judul } : undefined,
    tanggalPinjam: p.tanggalPinjam,
    tanggalJatuhTempo: p.tanggalJatuhTempo,
    tanggalKembali: p.tanggalKembali,
    status: p.status,
    denda: p.denda,
    terlambat,
    // denda berjalan (hanya untuk yang belum dikembalikan dan terlambat); tidak disimpan
    dendaBerjalan: terlambat ? selisihHari(p.tanggalJatuhTempo, hariIni()) * DENDA_PER_HARI : 0,
  };
}

async function muatDto(id: number) {
  const p = await AppDataSource.getRepository(Peminjaman).findOne({ where: { id }, relations: { anggota: true, buku: true } });
  return keDto(p!);
}

export async function buatPeminjaman(anggotaId: number, bukuId: number, tanggalPinjam?: string) {
  const id = await AppDataSource.transaction(async (m) => {
    // Kunci baris anggota lalu buku (urutan tetap) agar permintaan bersamaan tidak melewati batas/stok
    const anggota = await m.findOne(Anggota, { where: { id: anggotaId }, lock: { mode: "pessimistic_write" } });
    if (!anggota) throw new HttpError(404, "Anggota tidak ditemukan");

    const buku = await m.findOne(Buku, { where: { id: bukuId }, lock: { mode: "pessimistic_write" } });
    if (!buku) throw new HttpError(404, "Buku tidak ditemukan");

    if (buku.stok <= 0) throw new HttpError(400, "Stok buku habis, tidak dapat dipinjam");

    const aktif = await m.count(Peminjaman, { where: { anggotaId, status: "dipinjam" } });
    if (aktif >= MAKS_PINJAMAN_AKTIF) {
      throw new HttpError(400, `Anggota sudah meminjam ${MAKS_PINJAMAN_AKTIF} buku (batas maksimal)`);
    }

    const sama = await m.count(Peminjaman, { where: { anggotaId, bukuId, status: "dipinjam" } });
    if (sama > 0) throw new HttpError(400, "Anggota masih meminjam buku yang sama");

    const pinjam = tanggalPinjam ?? hariIni();
    buku.stok -= 1;
    await m.save(buku);
    const p = await m.save(
      m.create(Peminjaman, {
        anggotaId,
        bukuId,
        tanggalPinjam: pinjam,
        tanggalJatuhTempo: hitungJatuhTempo(pinjam),
        tanggalKembali: null,
        status: "dipinjam",
        denda: 0,
      }),
    );
    return p.id;
  });
  return muatDto(id);
}

export async function kembalikanBuku(id: number, tanggalKembali?: string) {
  await AppDataSource.transaction(async (m) => {
    const p = await m.findOne(Peminjaman, { where: { id }, lock: { mode: "pessimistic_write" } });
    if (!p) throw new HttpError(404, "Peminjaman tidak ditemukan");
    if (p.status !== "dipinjam") throw new HttpError(400, "Peminjaman ini sudah dikembalikan");

    const kembali = tanggalKembali ?? hariIni();
    if (selisihHari(p.tanggalPinjam, kembali) < 0) {
      throw new HttpError(400, "Tanggal kembali tidak boleh sebelum tanggal pinjam");
    }

    const buku = await m.findOne(Buku, { where: { id: p.bukuId }, lock: { mode: "pessimistic_write" } });
    if (!buku) throw new HttpError(404, "Buku tidak ditemukan");

    p.status = "dikembalikan";
    p.tanggalKembali = kembali;
    p.denda = hitungDenda(p.tanggalJatuhTempo, kembali);
    buku.stok += 1;
    await m.save(buku);
    await m.save(p);
  });
  return muatDto(id);
}

export async function daftarPeminjaman(filterAnggotaId?: number) {
  const data = await AppDataSource.getRepository(Peminjaman).find({
    where: filterAnggotaId ? { anggotaId: filterAnggotaId } : {},
    relations: { anggota: true, buku: true },
    order: { id: "DESC" },
  });
  return data.map(keDto);
}

export async function detailPeminjaman(id: number) {
  const p = await AppDataSource.getRepository(Peminjaman).findOne({ where: { id }, relations: { anggota: true, buku: true } });
  return p ? keDto(p) : null;
}
