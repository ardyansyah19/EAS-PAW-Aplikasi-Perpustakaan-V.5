import { z } from "zod";
import { teks } from "./common.schema";

const email = z
  .string({ error: "Email wajib diisi" })
  .trim()
  .toLowerCase()
  .min(1, "Email wajib diisi")
  .max(150, "Email maksimal 150 karakter")
  .email("Format email tidak valid");

const nim = z
  .string({ error: "NIM harus berupa teks" })
  .trim()
  .max(20, "NIM maksimal 20 karakter")
  .nullish()
  .transform((v) => (v ? v : null));

const role = z.enum(["admin", "mahasiswa"], { error: "Role harus admin atau mahasiswa" });

export const anggotaCreateSchema = z.object({
  nama: teks("Nama", 3, 100),
  email,
  password: z.string({ error: "Password wajib diisi" }).min(8, "Password minimal 8 karakter").max(72, "Password maksimal 72 karakter"),
  nim,
  role: role.default("mahasiswa"),
});

// Saat ubah, password opsional (kosong = tidak diganti)
export const anggotaUpdateSchema = z.object({
  nama: teks("Nama", 3, 100),
  email,
  password: z
    .string()
    .max(72, "Password maksimal 72 karakter")
    .optional()
    .transform((v) => (v ? v : undefined))
    .refine((v) => v === undefined || v.length >= 8, "Password minimal 8 karakter"),
  nim,
  role,
});
