import dotenv from "dotenv";

dotenv.config();

// Baca variabel wajib; gagal cepat dengan pesan jelas bila hilang.
function wajib(nama: string): string {
  const nilai = process.env[nama];
  if (nilai === undefined || nilai.trim() === "") {
    console.error(`[env] Variabel lingkungan "${nama}" belum diisi. Salin .env.example menjadi .env lalu lengkapi.`);
    process.exit(1);
  }
  return nilai.trim();
}

function angka(nama: string, bawaan?: number): number {
  const mentah = process.env[nama]?.trim();import dotenv from "dotenv";

dotenv.config();

// Baca variabel wajib; gagal cepat dengan pesan jelas bila hilang.
function wajib(nama: string): string {
  const nilai = process.env[nama];
  if (nilai === undefined || nilai.trim() === "") {
    console.error(`[env] Variabel lingkungan "${nama}" belum diisi. Salin .env.example menjadi .env lalu lengkapi.`);
    process.exit(1);
  }
  return nilai.trim();
}

function angka(nama: string, bawaan?: number): number {
  const mentah = process.env[nama]?.trim();
  if (!mentah && bawaan !== undefined) return bawaan;
  const n = Number(mentah ?? wajib(nama));
  if (!Number.isInteger(n) || n <= 0) {
    console.error(`[env] Variabel "${nama}" harus berupa bilangan bulat positif.`);
    process.exit(1);
  }
  return n;
}

const jwtSecret = wajib("JWT_SECRET");
if (jwtSecret.length < 32) {
  console.error("[env] JWT_SECRET minimal 32 karakter.");
  process.exit(1);
}

export const env = {
  port: angka("PORT", 3000),
  db: {
    host: wajib("DB_HOST"),
    port: angka("DB_PORT", 5432),
    user: wajib("DB_USER"),
    password: wajib("DB_PASSWORD"),
    name: wajib("DB_NAME"),
  },
  jwtSecret,
  jwtExpiresIn: wajib("JWT_EXPIRES_IN"),
  corsOrigins: wajib("CORS_ORIGINS")
    .split(",")
    .map((o) => o.trim())
    .filter(Boolean),
  // Opsional: izinkan origin jaringan lokal (localhost, 10.x, 172.16-31.x, 192.168.x) untuk uji lewat browser ponsel.
  corsLan: (process.env.CORS_ALLOW_LAN ?? "false").trim().toLowerCase() === "true",
  adminEmail: process.env.ADMIN_EMAIL?.trim().toLowerCase() ?? "",
  adminPassword: process.env.ADMIN_PASSWORD ?? "",
  produksi: process.env.NODE_ENV === "production",
};

  if (!mentah && bawaan !== undefined) return bawaan;
  const n = Number(mentah ?? wajib(nama));
  if (!Number.isInteger(n) || n <= 0) {
    console.error(`[env] Variabel "${nama}" harus berupa bilangan bulat positif.`);
    process.exit(1);
  }
  return n;
}

const jwtSecret = wajib("JWT_SECRET");
if (jwtSecret.length < 32) {
  console.error("[env] JWT_SECRET minimal 32 karakter.");
  process.exit(1);
}

export const env = {
  port: angka("PORT", 3000),
  db: {
    host: wajib("DB_HOST"),
    port: angka("DB_PORT", 5432),
    user: wajib("DB_USER"),
    password: wajib("DB_PASSWORD"),
    name: wajib("DB_NAME"),
  },
  jwtSecret,
  jwtExpiresIn: wajib("JWT_EXPIRES_IN"),
  corsOrigins: wajib("CORS_ORIGINS")
    .split(",")
    .map((o) => o.trim())
    .filter(Boolean),
  // Opsional: izinkan origin jaringan lokal (localhost, 10.x, 172.16-31.x, 192.168.x) untuk uji lewat browser ponsel.
  corsLan: (process.env.CORS_ALLOW_LAN ?? "false").trim().toLowerCase() === "true",
  adminEmail: process.env.ADMIN_EMAIL?.trim().toLowerCase() ?? "",
  adminPassword: process.env.ADMIN_PASSWORD ?? "",
  produksi: process.env.NODE_ENV === "production",
};
