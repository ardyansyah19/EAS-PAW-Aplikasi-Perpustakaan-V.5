import jwt, { type SignOptions } from "jsonwebtoken";
import { env } from "../config/env";
import type { RoleAnggota } from "../entities/Anggota";

export interface JwtPayload {
  sub: number;
  role: RoleAnggota;
}

export function tandatangani(payload: JwtPayload): string {
  // JWT standar mensyaratkan sub bertipe string; diubah ke number saat verifikasi
  return jwt.sign({ sub: String(payload.sub), role: payload.role }, env.jwtSecret, {
    expiresIn: env.jwtExpiresIn as SignOptions["expiresIn"],
  });
}

// Melempar galat bila token rusak/kedaluwarsa.
export function verifikasi(token: string): JwtPayload {
  const d = jwt.verify(token, env.jwtSecret) as jwt.JwtPayload;
  const sub = Number(d.sub);
  if (!Number.isInteger(sub) || (d.role !== "admin" && d.role !== "mahasiswa")) {
    throw new Error("Payload token tidak valid");
  }
  return { sub, role: d.role };
}
