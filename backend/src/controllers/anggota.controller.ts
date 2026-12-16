import type { Request, Response } from "express";
import bcrypt from "bcryptjs";
import { AppDataSource } from "../config/data-source";
import { Anggota } from "../entities/Anggota";
import { Peminjaman } from "../entities/Peminjaman";
import { HttpError } from "../utils/http-error";
import { created, ok } from "../utils/response";
import { anggotaAman } from "./auth.controller";

const repo = () => AppDataSource.getRepository(Anggota);

export async function list(_req: Request, res: Response) {
  const data = await repo().find({ order: { id: "ASC" } });
  return ok(res, data.map(anggotaAman));
}

export async function detail(req: Request, res: Response) {
  const a = await repo().findOneBy({ id: Number(req.params.id) });
  if (!a) throw new HttpError(404, "Anggota tidak ditemukan");
  return ok(res, anggotaAman(a));
}import type { Request, Response } from "express";
import bcrypt from "bcryptjs";
import { AppDataSource } from "../config/data-source";
import { Anggota } from "../entities/Anggota";
import { Peminjaman } from "../entities/Peminjaman";
import { HttpError } from "../utils/http-error";
import { created, ok } from "../utils/response";
import { anggotaAman } from "./auth.controller";

const repo = () => AppDataSource.getRepository(Anggota);

export async function list(_req: Request, res: Response) {
  const data = await repo().find({ order: { id: "ASC" } });
  return ok(res, data.map(anggotaAman));
}

export async function detail(req: Request, res: Response) {
  const a = await repo().findOneBy({ id: Number(req.params.id) });
  if (!a) throw new HttpError(404, "Anggota tidak ditemukan");
  return ok(res, anggotaAman(a));
}

export async function create(req: Request, res: Response) {
  const { nama, email, password, nim, role } = req.body;
  const hash = await bcrypt.hash(password, 10);
  const baru = await repo().save(repo().create({ nama, email, password: hash, nim, role }));
  return created(res, anggotaAman(baru), "Anggota ditambahkan");
}

export async function update(req: Request, res: Response) {
  const id = Number(req.params.id);
  const a = await repo().findOneBy({ id });
  if (!a) throw new HttpError(404, "Anggota tidak ditemukan");
  const { nama, email, password, nim, role } = req.body;
  // Admin tidak boleh menurunkan role dirinya sendiri (mencegah tidak ada admin tersisa)
  if (id === req.user!.id && role !== a.role) throw new HttpError(400, "Anda tidak dapat mengubah role akun sendiri");
  Object.assign(a, { nama, email, nim, role });
  if (password) a.password = await bcrypt.hash(password, 10);
  const simpan = await repo().save(a);
  return ok(res, anggotaAman(simpan), "Anggota diperbarui");
}

export async function remove(req: Request, res: Response) {
  const id = Number(req.params.id);
  if (id === req.user!.id) throw new HttpError(400, "Anda tidak dapat menghapus akun sendiri");
  const a = await repo().findOneBy({ id });
  if (!a) throw new HttpError(404, "Anggota tidak ditemukan");
  const pr = AppDataSource.getRepository(Peminjaman);
  if ((await pr.count({ where: { anggotaId: id, status: "dipinjam" } })) > 0) {
    throw new HttpError(409, "Anggota tidak dapat dihapus karena masih memiliki peminjaman aktif");
  }
  // FK RESTRICT juga menolak anggota yang punya riwayat (sudah dikembalikan)
  if ((await pr.count({ where: { anggotaId: id } })) > 0) {
    throw new HttpError(409, "Anggota tidak dapat dihapus karena memiliki riwayat peminjaman");
  }
  await repo().delete(id);
  return ok(res, null, "Anggota dihapus");
}


export async function create(req: Request, res: Response) {
  const { nama, email, password, nim, role } = req.body;
  const hash = await bcrypt.hash(password, 10);
  const baru = await repo().save(repo().create({ nama, email, password: hash, nim, role }));
  return created(res, anggotaAman(baru), "Anggota ditambahkan");
}

export async function update(req: Request, res: Response) {
  const id = Number(req.params.id);
  const a = await repo().findOneBy({ id });
  if (!a) throw new HttpError(404, "Anggota tidak ditemukan");
  const { nama, email, password, nim, role } = req.body;
  // Admin tidak boleh menurunkan role dirinya sendiri (mencegah tidak ada admin tersisa)
  if (id === req.user!.id && role !== a.role) throw new HttpError(400, "Anda tidak dapat mengubah role akun sendiri");
  Object.assign(a, { nama, email, nim, role });
  if (password) a.password = await bcrypt.hash(password, 10);
  const simpan = await repo().save(a);
  return ok(res, anggotaAman(simpan), "Anggota diperbarui");
}

export async function remove(req: Request, res: Response) {
  const id = Number(req.params.id);
  if (id === req.user!.id) throw new HttpError(400, "Anda tidak dapat menghapus akun sendiri");
  const a = await repo().findOneBy({ id });
  if (!a) throw new HttpError(404, "Anggota tidak ditemukan");
  const pr = AppDataSource.getRepository(Peminjaman);
  if ((await pr.count({ where: { anggotaId: id, status: "dipinjam" } })) > 0) {
    throw new HttpError(409, "Anggota tidak dapat dihapus karena masih memiliki peminjaman aktif");
  }
  // FK RESTRICT juga menolak anggota yang punya riwayat (sudah dikembalikan)
  if ((await pr.count({ where: { anggotaId: id } })) > 0) {
    throw new HttpError(409, "Anggota tidak dapat dihapus karena memiliki riwayat peminjaman");
  }
  await repo().delete(id);
  return ok(res, null, "Anggota dihapus");
}
