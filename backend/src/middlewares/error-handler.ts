import type { NextFunction, Request, Response } from "express";
import { ZodError } from "zod";
import { HttpError } from "../utils/http-error";

// Nama kolom unik -> pesan ramah
const PESAN_UNIK: Record<string, string> = {
  email: "Email sudah terdaftar",
  nim: "NIM sudah terdaftar",
  isbn: "ISBN sudah terdaftar",
};

function kodePg(err: unknown): { code?: string; detail?: string; constraint?: string } {
  const e = err as { code?: string; detail?: string; constraint?: string; driverError?: { code?: string; detail?: string; constraint?: string } };
  const d = e?.driverError ?? e;
  return { code: d?.code, detail: d?.detail, constraint: d?.constraint };
}

// Error handler terpusat (4 argumen). Semua galat dibalas dengan envelope; tanpa stack trace.
export function errorHandler(err: unknown, _req: Request, res: Response, _next: NextFunction) {
  // Validasi Zod
  if (err instanceof ZodError) {
    return res.status(400).json({
      success: false,
      message: "Data tidak valid",
      errors: err.issues.map((i) => ({ field: i.path.join(".") || "body", message: i.message })),
    });
  }

  // Galat bisnis/otorisasi
  if (err instanceof HttpError) {
    return res.status(err.status).json({ success: false, message: err.message });
  }

  // Galat dari express.json (JSON rusak / terlalu besar)
  const e = err as { type?: string; status?: number };
  if (e?.type === "entity.parse.failed") {
    return res.status(400).json({ success: false, message: "Format JSON tidak valid" });
  }
  if (e?.type === "entity.too.large") {
    return res.status(413).json({ success: false, message: "Ukuran data terlalu besar" });
  }

  // Galat PostgreSQL
  const pg = kodePg(err);
  if (pg.code === "23505") {
    const sumber = `${pg.detail ?? ""} ${pg.constraint ?? ""}`.toLowerCase();
    const kolom = Object.keys(PESAN_UNIK).find((k) => sumber.includes(`(${k})`) || sumber.includes(k));
    return res.status(409).json({ success: false, message: kolom ? PESAN_UNIK[kolom] : "Data sudah ada (duplikat)" });
  }
  if (pg.code === "23503") {
    return res.status(409).json({ success: false, message: "Data masih dipakai oleh data lain" });
  }
  if (pg.code === "23514") {
    return res.status(400).json({ success: false, message: "Data melanggar aturan basis data (mis. stok tidak boleh negatif)" });
  }

  // Lainnya: 500 generik; detail hanya di konsol
  console.error("[galat tak terduga]", err);
  return res.status(500).json({ success: false, message: "Terjadi kesalahan pada server" });
}
