import type { NextFunction, Request, Response } from "express";
import { HttpError } from "../utils/http-error";
import { verifikasi } from "../utils/jwt";

// Membaca "Authorization: Bearer <token>", memverifikasi JWT, mengisi req.user.
export function authMiddleware(req: Request, _res: Response, next: NextFunction) {
  const header = req.headers.authorization;
  if (!header || !header.startsWith("Bearer ")) {
    return next(new HttpError(401, "Token tidak ditemukan, silakan login"));
  }
  const token = header.slice(7).trim();
  try {
    const { sub, role } = verifikasi(token);
    req.user = { id: sub, role };
    next();
  } catch {
    next(new HttpError(401, "Token tidak valid atau sudah kedaluwarsa"));
  }import type { NextFunction, Request, Response } from "express";
import { HttpError } from "../utils/http-error";
import { verifikasi } from "../utils/jwt";

// Membaca "Authorization: Bearer <token>", memverifikasi JWT, mengisi req.user.
export function authMiddleware(req: Request, _res: Response, next: NextFunction) {
  const header = req.headers.authorization;
  if (!header || !header.startsWith("Bearer ")) {
    return next(new HttpError(401, "Token tidak ditemukan, silakan login"));
  }
  const token = header.slice(7).trim();
  try {
    const { sub, role } = verifikasi(token);
    req.user = { id: sub, role };
    next();
  } catch {
    next(new HttpError(401, "Token tidak valid atau sudah kedaluwarsa"));
  }
}
import type { NextFunction, Request, Response } from "express";
import { HttpError } from "../utils/http-error";
import { verifikasi } from "../utils/jwt";

// Membaca "Authorization: Bearer <token>", memverifikasi JWT, mengisi req.user.
export function authMiddleware(req: Request, _res: Response, next: NextFunction) {
  const header = req.headers.authorization;
  if (!header || !header.startsWith("Bearer ")) {
    return next(new HttpError(401, "Token tidak ditemukan, silakan login"));
  }
  const token = header.slice(7).trim();
  try {
    const { sub, role } = verifikasi(token);
    req.user = { id: sub, role };
    next();
  } catch {
    next(new HttpError(401, "Token tidak valid atau sudah kedaluwarsa"));
  }
}

}
