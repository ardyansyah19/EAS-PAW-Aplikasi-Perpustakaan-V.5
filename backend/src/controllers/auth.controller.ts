import type { Request, Response } from "express";
import bcrypt from "bcryptjs";
import { AppDataSource } from "../config/data-source";
import { Anggota } from "../entities/Anggota";
import { HttpError } from "../utils/http-error";
import { tandatangani } from "../utils/jwt";
import { created, ok } from "../utils/response";

const repo = () => AppDataSource.getRepository(Anggota);

// Hash tiruan untuk menyamakan waktu respons saat email tidak ditemukan
const HASH_TIRUAN = "$2b$10$CwTycUXWue0Thq9StjUM0uJ8l7oJ0q6T5n1x2cKXJkQ0xOQ8m0uKe";

// Bentuk anggota aman dikirim ke klien (tanpa password)
export function anggotaAman(a: Anggota) {
  return { id: a.id, nama: a.nama, email: a.email, role: a.role, nim: a.nim ?? null, createdAt: a.createdAt };
}

export async function register(req: Request, res: Response) {
  const { nama, email, password, nim } = req.body;
  const hash = await bcrypt.hash(password, 10);
  // role SELALU mahasiswa (BR-01); field role dari body sudah dibuang oleh skema
  const baru = await repo().save(repo().create({ nama, email, password: hash, nim: nim ?? null, role: "mahasiswa" }));
  return created(res, anggotaAman(baru), "Registrasi berhasil");import type { Request, Response } from "express";
import bcrypt from "bcryptjs";
import { AppDataSource } from "../config/data-source";
import { Anggota } from "../entities/Anggota";
import { HttpError } from "../utils/http-error";
import { tandatangani } from "../utils/jwt";
import { created, ok } from "../utils/response";

const repo = () => AppDataSource.getRepository(Anggota);

// Hash tiruan untuk menyamakan waktu respons saat email tidak ditemukan
const HASH_TIRUAN = "$2b$10$CwTycUXWue0Thq9StjUM0uJ8l7oJ0q6T5n1x2cKXJkQ0xOQ8m0uKe";

// Bentuk anggota aman dikirim ke klien (tanpa password)
export function anggotaAman(a: Anggota) {
  return { id: a.id, nama: a.nama, email: a.email, role: a.role, nim: a.nim ?? null, createdAt: a.createdAt };
}

export async function register(req: Request, res: Response) {
  const { nama, email, password, nim } = req.body;
  const hash = await bcrypt.hash(password, 10);
  // role SELALU mahasiswa (BR-01); field role dari body sudah dibuang oleh skema
  const baru = await repo().save(repo().create({ nama, email, password: hash, nim: nim ?? null, role: "mahasiswa" }));
  return created(res, anggotaAman(baru), "Registrasi berhasil");
}

export async function login(req: Request, res: Response) {
  const { email, password } = req.body;
  const a = await repo()
    .createQueryBuilder("a")
    .addSelect("a.password")
    .where("a.email = :email", { email })
    .getOne();
  const cocok = await bcrypt.compare(password, a?.password ?? HASH_TIRUAN);
  if (!a || !cocok) throw new HttpError(401, "Email atau password salah");
  const token = tandatangani({ sub: a.id, role: a.role });
  return ok(res, { token, anggota: anggotaAman(a) }, "Login berhasil");
}

export async function me(req: Request, res: Response) {
  const a = await repo().findOneBy({ id: req.user!.id });
  if (!a) throw new HttpError(401, "Akun tidak ditemukan, silakan login ulang");
  return ok(res, anggotaAman(a));
}

export async function updateMe(req: Request, res: Response) {
  const a = await repo().findOneBy({ id: req.user!.id });
  if (!a) throw new HttpError(401, "Akun tidak ditemukan, silakan login ulang");
  a.nama = req.body.nama;
  a.nim = req.body.nim ?? null;
  const simpan = await repo().save(a);
  return ok(res, anggotaAman(simpan), "Profil diperbarui");
}

}

export async function login(req: Request, res: Response) {
  const { email, password } = req.body;
  const a = await repo()
    .createQueryBuilder("a")
    .addSelect("a.password")
    .where("a.email = :email", { email })
    .getOne();
  const cocok = await bcrypt.compare(password, a?.password ?? HASH_TIRUAN);
  if (!a || !cocok) throw new HttpError(401, "Email atau password salah");
  const token = tandatangani({ sub: a.id, role: a.role });
  return ok(res, { token, anggota: anggotaAman(a) }, "Login berhasil");
}

export async function me(req: Request, res: Response) {
  const a = await repo().findOneBy({ id: req.user!.id });
  if (!a) throw new HttpError(401, "Akun tidak ditemukan, silakan login ulang");
  return ok(res, anggotaAman(a));
}

export async function updateMe(req: Request, res: Response) {
  const a = await repo().findOneBy({ id: req.user!.id });
  if (!a) throw new HttpError(401, "Akun tidak ditemukan, silakan login ulang");
  a.nama = req.body.nama;
  a.nim = req.body.nim ?? null;
  const simpan = await repo().save(a);
  return ok(res, anggotaAman(simpan), "Profil diperbarui");
}
