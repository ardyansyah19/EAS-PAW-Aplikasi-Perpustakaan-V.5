import "reflect-metadata"; // harus paling awal
import os from "node:os";
import { app } from "./app";
import { AppDataSource } from "./config/data-source";
import { env } from "./config/env";

async function mulai() {
  try {
    await AppDataSource.initialize();
    console.log(`[db] Terhubung ke PostgreSQL ${env.db.host}:${env.db.port}/${env.db.name}`);
    // 0.0.0.0 agar terjangkau dari ponsel (mode LAN)
    app.listen(env.port, "0.0.0.0", () => {
      console.log(`[server] Perpustakaan API berjalan di http://0.0.0.0:${env.port}/api`);
      // Alamat yang dapat dipakai ponsel (satu Wi-Fi). Isi ini ke "Pengaturan server" di aplikasi.
      const lan = Object.values(os.networkInterfaces())
        .flat()
        .filter((i) => i && i.family === "IPv4" && !i.internal)
        .map((i) => `http://${i!.address}:${env.port}/api`);
      if (lan.length) {
        console.log("[server] Alamat untuk ponsel (uji dengan menambah /health di browser ponsel):");
        lan.forEach((a) => console.log(`         ${a}`));
      }
    });
  } catch (e) {
    console.error("[server] Gagal memulai:", (e as Error).message);
    process.exit(1);
  }
}

mulai();
