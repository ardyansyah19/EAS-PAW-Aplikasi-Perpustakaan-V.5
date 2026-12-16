import type { Request, Response } from "express";
import { AppDataSource } from "../config/data-source";
import { Anggota } from "../entities/Anggota";
import { Buku } from "../entities/Buku";
import { Peminjaman } from "../entities/Peminjaman";
import { ok } from "../utils/response";
import { hariIni } from "../utils/tanggal";

export async function ringkasan(_req: Request, res: Response) {
  const pr = AppDataSource.getRepository(Peminjaman);
  const [totalBuku, totalAnggota, peminjamanAktif, terlambat, populer] = await Promise.all([
    AppDataSource.getRepository(Buku).count(),
    AppDataSource.getRepository(Anggota).count(),
    pr.count({ where: { status: "dipinjam" } }),
    pr
      .createQueryBuilder("p")
      .where("p.status = :s", { s: "dipinjam" })
      .andWhere("p.tanggalJatuhTempo < :hari", { hari: hariIni() })
      .getCount(),
    pr
      .createQueryBuilder("p")
      .innerJoin("p.buku", "b")
      .seleimport type { Request, Response } from "express";
import { AppDataSource } from "../config/data-source";
import { Anggota } from "../entities/Anggota";
import { Buku } from "../entities/Buku";
import { Peminjaman } from "../entities/Peminjaman";
import { ok } from "../utils/response";
import { hariIni } from "../utils/tanggal";

export async function ringkasan(_req: Request, res: Response) {
  const pr = AppDataSource.getRepository(Peminjaman);
  const [totalBuku, totalAnggota, peminjamanAktif, terlambat, populer] = await Promise.all([
    AppDataSource.getRepository(Buku).count(),
    AppDataSource.getRepository(Anggota).count(),
    pr.count({ where: { status: "dipinjam" } }),
    pr
      .createQueryBuilder("p")
      .where("p.status = :s", { s: "dipinjam" })
      .andWhere("p.tanggalJatuhTempo < :hari", { hari: hariIni() })
      .getCount(),
    pr
      .createQueryBuilder("p")
      .innerJoin("p.buku", "b")
      .select("b.id", "id")
      .addSelect("b.judul", "judul")
      .addSelect("b.penulis", "penulis")
      .addSelect("COUNT(p.id)", "totalDipinjam")
      .groupBy("b.id")
      .orderBy("COUNT(p.id)", "DESC")
      .addOrderBy("b.id", "ASC")
      .limit(5)
      .getRawMany(),
  ]);
  return ok(res, {
    totalBuku,
    totalAnggota,
    peminjamanAktif,
    terlambat,
    bukuPopuler: populer.map((r) => ({ id: Number(r.id), judul: r.judul, penulis: r.penulis, totalDipinjam: Number(r.totalDipinjam) })),
  });
}
ct("b.id", "id")
      .addSelect("b.judul", "judul")
      .addSelect("b.penulis", "penulis")
      .addSelect("COUNT(p.id)", "totalDipinjam")
      .groupBy("b.id")
      .orderBy("COUNT(p.id)", "DESC")
      .addOrderBy("b.id", "ASC")
      .limit(5)
      .getRawMany(),
  ]);
  return ok(res, {
    totalBuku,
    totalAnggota,
    peminjamanAktif,
    terlambat,
    bukuPopuler: populer.map((r) => ({ id: Number(r.id), judul: r.judul, penulis: r.penulis, totalDipinjam: Number(r.totalDipinjam) })),
  });
}
