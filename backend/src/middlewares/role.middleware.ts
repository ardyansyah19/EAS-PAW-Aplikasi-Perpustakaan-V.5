import type { NextFunction, Request, Response } from "express";
import { HttpError } from "../utils/http-error";

// Dipakai setelah authMiddleware. Contoh: role("admin")
export function role(...diizinkan: Array<"admin" | "mahasiswa">) {
  return (req: Request, _res: Response, next: NextFunction) => {
    if (!req.user) return next(new HttpError(401, "Silakan login terlebih dahulu"));
    if (!diizinkan.includes(req.user.role)) {
      return next(new HttpError(403, "Anda tidak memiliki izin untuk aksi ini"));
    }
    next();
  };
}
