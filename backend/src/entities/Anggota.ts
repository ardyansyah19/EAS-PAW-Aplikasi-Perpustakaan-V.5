import { Column, CreateDateColumn, Entity, OneToMany, PrimaryGeneratedColumn } from "typeorm";
import { Peminjaman } from "./Peminjaman";

export type RoleAnggota = "admin" | "mahasiswa";

@Entity({ name: "anggota" })
export class Anggota {
  @PrimaryGeneratedColumn()
  id: number;

  @Column({ type: "varchar", length: 100 })
  nama: string;

  @Column({ type: "varchar", length: 150, unique: true })
  email: string;

  // Hash bcryptjs. select:false => tidak ikut query biasa, harus diminta lewat addSelect.
  @Column({ type: "varchar", length: 255, select: false })
  password: string;

  @Column({ type: "enum", enum: ["admin", "mahasiswa"], default: "mahasiswa" })
  role: RoleAnggota;

  @Column({ type: "varchar", length: 20, unique: true, nullable: true })
  nim: string | null;

  @CreateDateColumn({ type: "timestamp" })
  createdAt: Date;

  @OneToMany(() => Peminjaman, (p) => p.anggota)
  peminjaman: Peminjaman[];
}
import { Column, CreateDateColumn, Entity, OneToMany, PrimaryGeneratedColumn } from "typeorm";
import { Peminjaman } from "./Peminjaman";

export type RoleAnggota = "admin" | "mahasiswa";

@Entity({ name: "anggota" })
export class Anggota {
  @PrimaryGeneratedColumn()
  id: number;

  @Column({ type: "varchar", length: 100 })
  nama: string;

  @Column({ type: "varchar", length: 150, unique: true })
  email: string;

  // Hash bcryptjs. select:false => tidak ikut query biasa, harus diminta lewat addSelect.
  @Column({ type: "varchar", length: 255, select: false })
  password: string;

  @Column({ type: "enum", enum: ["admin", "mahasiswa"], default: "mahasiswa" })
  role: RoleAnggota;

  @Column({ type: "varchar", length: 20, unique: true, nullable: true })
  nim: string | null;

  @CreateDateColumn({ type: "timestamp" })
  createdAt: Date;

  @OneToMany(() => Peminjaman, (p) => p.anggota)
  peminjaman: Peminjaman[];
}
