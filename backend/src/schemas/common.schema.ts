import { z } from "zod";

// Param :id harus bilangan bulat positif (z.coerce karena param berupa string)
export const idParamSchema = z.object({
  id: z.coerce
    .number({ error: "ID harus berupa angka" })
    .int("ID harus bilangan bulat")
    .positive("ID harus lebih dari 0"),
});

export const tanggalSchema = z
  .string({ error: "Tanggal harus berupa teks" })
  .regex(/^\d{4}-\d{2}-\d{2}$/, "Format tanggal harus YYYY-MM-DD")
  .refine((s) => {
    const d = new Date(`${s}T00:00:00Z`);
    return !Number.isNaN(d.getTime()) && d.toISOString().slice(0, 10) === s;
  }, "Tanggal tidak valid");

// Teks wajib: trim, lalu cek panjang dengan pesan Indonesia
export function teks(label: string, min: number, max: number) {
  return z
    .string({ error: `${label} wajib diisi` })
    .trim()
    .min(min, min === 1 ? `${label} wajib diisi` : `${label} minimal ${min} karakter`)
    .max(max, `${label} maksimal ${max} karakter`);
}
