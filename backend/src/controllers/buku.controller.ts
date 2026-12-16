import type { Request, Response } from "express";
import { AppDataSource } from "../config/data-source";
import { Buku } from "../entities/Buku";
import { Peminjaman } from "../entities/Peminjaman";
import type { BukuQuery } from "../schemas/buku.schema";
import { HttpError } from "../utils/http-error";
import { created, ok } from "../utils/response";

const repo = () => AppDataSource.getRepository(Buku);

// Whitelist kolom urut: nama kolom TIDAK pernah diambil langsung dari input
const KOLOM_URUT: Record<BukuQuery["sort"], string> = {
  id: "b.id",
  judul: "b.judul",
  penulis: "b.penulis",
  stok: "b.stok",
};

// Escape karakter khusus LIKE agar % dan _ dari pengguna dianggap teks biasa
const escapeLike = (s: string) => s.replace(/[\\%_]/g, (c) => `\\${c}`);

export async function list(req: Request, res: Response) {import type { Request, Response } from "express";
import { AppDataSource } from "../config/data-source";
import { Buku } from "../entities/Buku";
import { Peminjaman } from "../entities/Peminjaman";
import type { BukuQuery } from "../schemas/buku.schema";
import { HttpError } from "../utils/http-error";
import { created, ok } from "../utils/response";

const repo = () => AppDataSource.getRepository(Buku);

// Whitelist kolom urut: nama kolom TIDAK pernah diambil langsung dari input
const KOLOM_URUT: Record<BukuQuery["sort"], string> = {
  id: "b.id",
  judul: "b.judul",
  penulis: "b.penulis",
  stok: "b.stok",
};

// Escape karakter khusus LIKE agar % dan _ dari pengguna dianggap teks biasa
const escapeLike = (s: string) => s.replace(/[\\%_]/g, (c) => `\\${c}`);

export async function list(req: Request, res: Response) {
  const { q, kategori, tersedia, page, limit, sort, order } = req.query as unknown as BukuQuery;
  const qb = repo().createQueryBuilder("b");

  if (q) {
    // Query berparameter (:q), bukan penyisipan string
    qb.andWhere("(b.judul ILIKE :q OR b.penulis ILIKE :q OR b.isbn ILIKE :q)", { q: `%${escapeLike(q)}%` });
  }
  if (kategori) qb.andWhere("LOWER(b.kategori) = LOWER(:kategori)", { kategori });
  if (tersedia) qb.andWhere("b.stok > 0");

  qb.orderBy(KOLOM_URUT[sort], order === "desc" ? "DESC" : "ASC");
  if (sort !== "id") qb.addOrderBy("b.id", "ASC");
  qb.skip((page - 1) * limit).take(limit);

  const [data, total] = await qb.getManyAndCount();
  return ok(res, data, undefined, { meta: { page, limit, total, totalPages: Math.max(1, Math.ceil(total / limit)) } });
}

export async function detail(req: Request, res: Response) {
  const b = await repo().findOneBy({ id: Number(req.params.id) });
  if (!b) throw new HttpError(404, "Buku tidak ditemukan");
  return ok(res, b);
}

export async function create(req: Request, res: Response) {
  const { judul, penulis, isbn, kategori, stok, sampul } = req.body;
  const baru = await repo().save(repo().create({ judul, penulis, isbn, kategori, stok, sampul: sampul ?? null }));
  return created(res, baru, "Buku ditambahkan");
}

export async function update(req: Request, res: Response) {
  const b = await repo().findOneBy({ id: Number(req.params.id) });
  if (!b) throw new HttpError(404, "Buku tidak ditemukan");
  const { judul, penulis, isbn, kategori, stok, sampul } = req.body;
  Object.assign(b, { judul, penulis, isbn, kategori, stok });
  // sampul: tidak dikirim = tetap; null = hapus; string = ganti
  if (sampul !== undefined) b.sampul = sampul;
  const simpan = await repo().save(b);
  return ok(res, simpan, "Buku diperbarui");
}

export async function remove(req: Request, res: Response) {
  const id = Number(req.params.id);
  const b = await repo().findOneBy({ id });
  if (!b) throw new HttpError(404, "Buku tidak ditemukan");
  const riwayat = await AppDataSource.getRepository(Peminjaman).count({ where: { bukuId: id } });
  if (riwayat > 0) throw new HttpError(409, "Buku tidak dapat dihapus karena memiliki riwayat peminjaman");
  await repo().delete(id);
  // 200 + JSON (bukan 204) agar cocok dengan request() di frontend
  return ok(res, null, "Buku dihapus");
}

  const { q, kategori, tersedia, page, limit, sort, order } = req.query as unknown as BukuQuery;
  const qb = repo().createQueryBuilder("b");

  if (q) {
    // Query berparameter (:q), bukan penyisipan string
    qb.andWhere("(b.judul ILIKE :q OR b.penulis ILIKE :q OR b.isbn ILIKE :q)", { q: `%${escapeLike(q)}%` });
  }
  if (kategori) qb.andWhere("LOWER(b.kategori) = LOWER(:kategori)", { kategori });
  if (tersedia) qb.andWhere("b.stok > 0");

  qb.orderBy(KOLOM_URUT[sort], order === "desc" ? "DESC" : "ASC");
  if (sort !== "id") qb.addOrderBy("b.id", "ASC");
  qb.skip((page - 1) * limit).take(limit);

  const [data, total] = await qb.getManyAndCount();
  return ok(res, data, undefined, { meta: { page, limit, total, totalPages: Math.max(1, Math.ceil(total / limit)) } });
}

export async function detail(req: Request, res: Response) {
  const b = await repo().findOneBy({ id: Number(req.params.id) });
  if (!b) throw new HttpError(404, "Buku tidak ditemukan");
  return ok(res, b);
}

export async function create(req: Request, res: Response) {
  const { judul, penulis, isbn, kategori, stok, sampul } = req.body;
  const baru = await repo().save(repo().create({ judul, penulis, isbn, kategori, stok, sampul: sampul ?? null }));
  return created(res, baru, "Buku ditambahkan");
}

export async function update(req: Request, res: Response) {
  const b = await repo().findOneBy({ id: Number(req.params.id) });
  if (!b) throw new HttpError(404, "Buku tidak ditemukan");
  const { judul, penulis, isbn, kategori, stok, sampul } = req.body;
  Object.assign(b, { judul, penulis, isbn, kategori, stok });
  // sampul: tidak dikirim = tetap; null = hapus; string = ganti
  if (sampul !== undefined) b.sampul = sampul;
  const simpan = await repo().save(b);
  return ok(res, simpan, "Buku diperbarui");
}

export async function remove(req: Request, res: Response) {
  const id = Number(req.params.id);
  const b = await repo().findOneBy({ id });
  if (!b) throw new HttpError(404, "Buku tidak ditemukan");
  const riwayat = await AppDataSource.getRepository(Peminjaman).count({ where: { bukuId: id } });
  if (riwayat > 0) throw new HttpError(409, "Buku tidak dapat dihapus karena memiliki riwayat peminjaman");
  await repo().delete(id);
  // 200 + JSON (bukan 204) agar cocok dengan request() di frontend
  return ok(res, null, "Buku dihapus");
}
