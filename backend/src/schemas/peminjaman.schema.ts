import { z } from "zod";
import { tanggalSchema } from "./common.schema";

const idAngka = (label: string) =>
  z.number({ error: `${label} wajib diisi dan berupa angka` }).int(`${label} harus bilangan bulat`).positive(`${label} tidak valid`);

export const peminjamanCreateSchema = z.object({
  anggotaId: idAngka("Anggota"),
  bukuId: idAngka("Buku"),
  tanggalPinjam: tanggalSchema.optional(),
});

export const pengembalianSchema = z
  .object({ tanggalKembali: tanggalSchema.optional() })
  .default({});
