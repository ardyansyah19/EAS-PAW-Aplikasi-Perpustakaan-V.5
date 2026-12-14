import type { NextFunction, Request, Response } from "express";

// Logger buatan sendiri: metode, path, status, durasi.
export function logger(req: Request, res: Response, next: NextFunction) {
  const mulai = process.hrtime.bigint();
  res.on("finish", () => {
    const ms = Number(process.hrtime.bigint() - mulai) / 1e6;
    const waktu = new Date().toISOString();
    console.log(`[${waktu}] ${req.method} ${req.originalUrl} ${res.statusCode} ${ms.toFixed(1)}ms`);
  });
  next();
}
