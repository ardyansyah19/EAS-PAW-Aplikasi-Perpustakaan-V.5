import { z } from "zod";
import { teks } from "./common.schema";

const email = z
  .string({ error: "Email wajib diisi" })
  .trim()
  .toLowerCase()
  .min(1, "Email wajib diisi")
  .max(150, "Email maksimal 150 karakter")
  .email("Format email tidak valid");

const nimOpsional = z
  .string({ error: "NIM harus berupa teks" })
  .trim()
  .max(20, "NIM maksimal 20 karakter")
  .optional()
  .transform((v) => (v ? v : undefined));

// Catatan: field "role" tidak ada di skema; z.object membuang field asing (BR-01).
export const registerSchema = z.object({
  nama: teks("Nama", 3, 100),
  email,
  password: z
    .string({ error: "Password wajib diisi" })
    .min(8, "Password minimal 8 karakter")
    .max(72, "Password maksimal 72 karakter"),
  nim: nimOpsional,
});

export const loginSchema = z.object({
  email,
  password: z.string({ error: "Password wajib diisi" }).min(1, "Password wajib diisi"),
});

export const updateProfilSchema = z.object({
  nama: teks("Nama", 3, 100),
  nim: nimOpsional,
});
