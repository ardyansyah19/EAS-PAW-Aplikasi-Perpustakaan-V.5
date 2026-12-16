import type { Request, Response } from "express";
import { HttpError } from "../utils/http-error";
import { created, ok } from "../utils/response";
import { buatPeminjaman, daftarPeminjaman, detailPeminjaman, kembalikanBuku } from "../services/peminjaman.service";

export async function list(req: Request, res: Response) {
  // Mahasiswa: filter DARI TOKEN, tidak pernah dari query/body (BR-13)
  const filter = req.user!.role === "admin" ? undefined : req.user!.id;
  return ok(res, await daftarPeminjaman(filter));
}

export async function detail(req: Request, res: Response) {
  const p = await detailPeminjaman(Number(req.params.id));
  if (!p) throw new HttpError(404, "Peminjaman tidak ditemukan");
  if (req.user!.role !== "admin" && p.anggotaId !== req.user!.id) {
    throw new HttpError(403, "Anda tidak berhak mengakses data peminjaman ini");
  }
  return ok(res, p);
}

export async function create(req: Request, res: Response) {
  const { anggotaId, bukuId, tanggalPinjam } = req.body;
  return created(res, await buatPeminjaman(anggotaId, bukuId, tanggalPinjam), "Peminjaman dicatat");
}

export async function kembalikan(req: Request, res: Response) {
  const hasil = await kembalikanBuku(Number(req.params.id), req.body?.tanggalKembali);
  return ok(res, hasil, "Pengembalian dicatat");
}
import type { Request, Response } from "express";
import { HttpError } from "../utils/http-error";
import { created, ok } from "../utils/response";
import { buatPeminjaman, daftarPeminjaman, detailPeminjaman, kembalikanBuku } from "../services/peminjaman.service";

export async function list(req: Request, res: Response) {
  // Mahasiswa: filter DARI TOKEN, tidak pernah dari query/body (BR-13)
  const filter = req.user!.role === "admin" ? undefined : req.user!.id;
  return ok(res, await daftarPeminjaman(filter));
}

export async function detail(req: Request, res: Response) {
  const p = await detailPeminjaman(Number(req.params.id));
  if (!p) throw new HttpError(404, "Peminjaman tidak ditemukan");
  if (req.user!.role !== "admin" && p.anggotaId !== req.user!.id) {
    throw new HttpError(403, "Anda tidak berhak mengakses data peminjaman ini");
  }
  return ok(res, p);
}

export async function create(req: Request, res: Response) {
  const { anggotaId, bukuId, tanggalPinjam } = req.body;
  return created(res, await buatPeminjaman(anggotaId, bukuId, tanggalPinjam), "Peminjaman dicatat");
}

export async function kembalikan(req: Request, res: Response) {
  const hasil = await kembalikanBuku(Number(req.params.id), req.body?.tanggalKembali);
  return ok(res, hasil, "Pengembalian dicatat");
}
