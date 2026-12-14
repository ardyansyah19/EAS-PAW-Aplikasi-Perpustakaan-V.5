import { z } from "zod";
import { teks } from "./common.schema";

const sampul = z
  .string({ error: "Sampul harus berupa teks" })
  .regex(/^data:image\/(jpeg|jpg|png|webp);base64,[A-Za-z0-9+/=]+$/, "Sampul harus berupa gambar (data URL base64)")
  .max(4_000_000, "Ukuran sampul terlalu besar")
  .nullish();

export const bukuBodySchema = z.object({
  judul: teks("Judul", 1, 200),
  penulis: teks("Penulis", 1, 150),
  isbn: teks("ISBN", 1, 20),
  kategori: teks("Kategori", 1, 60).default("Umum"),
  stok: z
    .number({ error: "Stok harus berupa angka" })
    .int("Stok harus bilangan bulat")
    .min(0, "Stok tidak boleh negatif")
    .max(100000, "Stok terlalu besar (maksimal 100000)"),
  sampul,
});

export const bukuQuerySchema = z.object({
  q: z.string().trim().max(100, "Kata kunci maksimal 100 karakter").optional(),
  kategori: z.string().trim().max(60).optional(),
  tersedia: z
    .enum(["true", "false"], { error: "tersedia harus true atau false" })
    .optional()
    .transform((v) => v === "true"),
  page: z.coerce.number({ error: "page harus angka" }).int().min(1, "page minimal 1").default(1),
  limit: z.coerce
    .number({ error: "limit harus angka" })
    .int()
    .min(1, "limit minimal 1")
    .max(50, "limit maksimal 50")
    .default(10),
  sort: z.enum(["id", "judul", "penulis", "stok"], { error: "sort tidak valid" }).default("id"),
  order: z.enum(["asc", "desc"], { error: "order harus asc atau desc" }).default("asc"),
});

export type BukuQuery = z.infer<typeof bukuQuerySchema>;
