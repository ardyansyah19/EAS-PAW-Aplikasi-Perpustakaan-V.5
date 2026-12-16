import { Check, Column, CreateDateColumn, Entity, Index, OneToMany, PrimaryGeneratedColumn } from "typeorm";
import { Peminjaman } from "./Peminjaman";

@Entity({ name: "buku" })
@Check("CHK_buku_stok_nonnegatif", `"stok" >= 0`)
export class Buku {
  @PrimaryGeneratedColumn()
  id: number;

  @Index()
  @Column({ type: "varchar", length: 200 })
  judul: string;

  @Column({ type: "varchar", length: 150 })
  penulis: string;
import { Check, Column, CreateDateColumn, Entity, Index, OneToMany, PrimaryGeneratedColumn } from "typeorm";
import { Peminjaman } from "./Peminjaman";

@Entity({ name: "buku" })
@Check("CHK_buku_stok_nonnegatif", `"stok" >= 0`)
export class Buku {
  @PrimaryGeneratedColumn()
  id: number;

  @Index()
  @Column({ type: "varchar", length: 200 })
  judul: string;

  @Column({ type: "varchar", length: 150 })
  penulis: string;

  @Column({ type: "varchar", length: 20, unique: true })
  isbn: string;

  @Index()
  @Column({ type: "varchar", length: 60, default: "Umum" })
  kategori: string;

  @Column({ type: "int" })
  stok: number;

  // Data URL base64 hasil kamera (opsional)
  @Column({ type: "text", nullable: true })
  sampul: string | null;

  @CreateDateColumn({ type: "timestamp" })
  createdAt: Date;

  @OneToMany(() => Peminjaman, (p) => p.buku)
  peminjaman: Peminjaman[];
}

  @Column({ type: "varchar", length: 20, unique: true })
  isbn: string;

  @Index()
  @Column({ type: "varchar", length: 60, default: "Umum" })
  kategori: string;

  @Column({ type: "int" })
  stok: number;

  // Data URL base64 hasil kamera (opsional)
  @Column({ type: "text", nullable: true })
  sampul: string | null;

  @CreateDateColumn({ type: "timestamp" })
  createdAt: Date;

  @OneToMany(() => Peminjaman, (p) => p.buku)
  peminjaman: Peminjaman[];
}
