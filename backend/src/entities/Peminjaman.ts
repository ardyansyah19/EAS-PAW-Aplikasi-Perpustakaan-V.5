import { Column, Entity, Index, JoinColumn, ManyToOne, PrimaryGeneratedColumn } from "typeorm";
import { Anggota } from "./Anggota";
import { Buku } from "./Buku";

export type StatusPeminjaman = "dipinjam" | "dikembalikan";

@Entity({ name: "peminjaman" })
@Index(["anggotaId", "status"])
@Index(["bukuId"])
export class Peminjaman {
  @PrimaryGeneratedColumn()
  id: number;

  @Column({ type: "int" })
  anggotaId: number;

  @Column({ type: "int" })
  bukuId: number;

  @ManyToOne(() => Anggota, (a) => a.peminjaman, { onDelete: "RESTRICT", nullable: false })
  @JoinColumn({ name: "anggotaId" })
  anggota: Anggota;

  @ManyToOne(() => Buku, (b) => b.peminjaman, { onDelete: "RESTRICT", nullable: false })
  @JoinColumn({ name: "bukuId" })
  buku: Buku;

  // Tipe date => string "YYYY-MM-DD" (tanpa zona waktu, hindari selisih sehari)
  @Column({ type: "date" })
  tanggalPinjam: string;

  @Column({ type: "date" })
  tanggalJatuhTempo: string;

  @Column({ type: "date", nullable: true })
  tanggalKembali: string | null;

  @Column({ type: "enum", enum: ["dipinjam", "dikembalikan"], default: "dipinjam" })
  status: StatusPeminjaman;

  @Column({ type: "int", default: 0 })
  denda: number;
}import { Column, Entity, Index, JoinColumn, ManyToOne, PrimaryGeneratedColumn } from "typeorm";
import { Anggota } from "./Anggota";
import { Buku } from "./Buku";

export type StatusPeminjaman = "dipinjam" | "dikembalikan";

@Entity({ name: "peminjaman" })
@Index(["anggotaId", "status"])
@Index(["bukuId"])
export class Peminjaman {
  @PrimaryGeneratedColumn()
  id: number;

  @Column({ type: "int" })
  anggotaId: number;

  @Column({ type: "int" })
  bukuId: number;

  @ManyToOne(() => Anggota, (a) => a.peminjaman, { onDelete: "RESTRICT", nullable: false })
  @JoinColumn({ name: "anggotaId" })
  anggota: Anggota;

  @ManyToOne(() => Buku, (b) => b.peminjaman, { onDelete: "RESTRICT", nullable: false })
  @JoinColumn({ name: "bukuId" })
  buku: Buku;

  // Tipe date => string "YYYY-MM-DD" (tanpa zona waktu, hindari selisih sehari)
  @Column({ type: "date" })
  tanggalPinjam: string;

  @Column({ type: "date" })
  tanggalJatuhTempo: string;

  @Column({ type: "date", nullable: true })
  tanggalKembali: string | null;

  @Column({ type: "enum", enum: ["dipinjam", "dikembalikan"], default: "dipinjam" })import { Column, Entity, Index, JoinColumn, ManyToOne, PrimaryGeneratedColumn } from "typeorm";
import { Anggota } from "./Anggota";
import { Buku } from "./Buku";

export type StatusPeminjaman = "dipinjam" | "dikembalikan";

@Entity({ name: "peminjaman" })
@Index(["anggotaId", "status"])
@Index(["bukuId"])
export class Peminjaman {
  @PrimaryGeneratedColumn()
  id: number;

  @Column({ type: "int" })
  anggotaId: number;

  @Column({ type: "int" })
  bukuId: number;

  @ManyToOne(() => Anggota, (a) => a.peminjaman, { onDelete: "RESTRICT", nullable: false })
  @JoinColumn({ name: "anggotaId" })
  anggota: Anggota;

  @ManyToOne(() => Buku, (b) => b.peminjaman, { onDelete: "RESTRICT", nullable: false })
  @JoinColumn({ name: "bukuId" })
  buku: Buku;

  // Tipe date => string "YYYY-MM-DD" (tanpa zona waktu, hindari selisih sehari)
  @Column({ type: "date" })
  tanggalPinjam: string;

  @Column({ type: "date" })
  tanggalJatuhTempo: string;

  @Column({ type: "date", nullable: true })
  tanggalKembali: string | null;

  @Column({ type: "enum", enum: ["dipinjam", "dikembalikan"], default: "dipinjam" })
  status: StatusPeminjaman;

  @Column({ type: "int", default: 0 })
  denda: number;
}
import { Column, Entity, Index, JoinColumn, ManyToOne, PrimaryGeneratedColumn } from "typeorm";
import { Anggota } from "./Anggota";
import { Buku } from "./Buku";

export type StatusPeminjaman = "dipinjam" | "dikembalikan";

@Entity({ name: "peminjaman" })
@Index(["anggotaId", "status"])
@Index(["bukuId"])
export class Peminjaman {
  @PrimaryGeneratedColumn()
  id: number;

  @Column({ type: "int" })
  anggotaId: number;

  @Column({ type: "int" })
  bukuId: number;

  @ManyToOne(() => Anggota, (a) => a.peminjaman, { onDelete: "RESTRICT", nullable: false })
  @JoinColumn({ name: "anggotaId" })
  anggota: Anggota;

  @ManyToOne(() => Buku, (b) => b.peminjaman, { onDelete: "RESTRICT", nullable: false })
  @JoinColumn({ name: "bukuId" })
  buku: Buku;

  // Tipe date => string "YYYY-MM-DD" (tanpa zona waktu, hindari selisih sehari)
  @Column({ type: "date" })
  tanggalPinjam: string;

  @Column({ type: "date" })
  tanggalJatuhTempo: string;

  @Column({ type: "date", nullable: true })
  tanggalKembali: string | null;

  @Column({ type: "enum", enum: ["dipinjam", "dikembalikan"], default: "dipinjam" })
  status: StatusPeminjaman;

  @Column({ type: "int", default: 0 })
  denda: number;
}

  status: StatusPeminjaman;

  @Column({ type: "int", default: 0 })
  denda: number;
}

