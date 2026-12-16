import "reflect-metadata";
import { DataSource } from "typeorm";
import { env } from "./env";
import { Anggota } from "../entities/Anggota";
import { Buku } from "../entities/Buku";
import { Peminjaman } from "../entities/Peminjaman";

export const AppDataSource = new DataSource({
  type: "postgres",
  host: env.db.host,
  port: env.db.port,
  username: env.db.user,
  password: env.db.password,
  database: env.db.name,
  entities: [Anggota, Buku, Peminjaman],
  // synchronize hanya untuk pengembangan/demo (lihat docs/02 bagian 6)
  synchronize: true,
  logging: false,
});
import "reflect-metadata";
import { DataSource } from "typeorm";
import { env } from "./env";
import { Anggota } from "../entities/Anggota";
import { Buku } from "../entities/Buku";
import { Peminjaman } from "../entities/Peminjaman";

export const AppDataSource = new DataSource({
  type: "postgres",
  host: env.db.host,
  port: env.db.port,
  username: env.db.user,
  password: env.db.password,
  database: env.db.name,
  entities: [Anggota, Buku, Peminjaman],
  // synchronize hanya untuk pengembangan/demo (lihat docs/02 bagian 6)
  synchronize: true,
  logging: false,
});
