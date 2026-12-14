// Semua tanggal diperlakukan sebagai string "YYYY-MM-DD" pada zona waktu Asia/Jakarta,
// agar tidak ada selisih sehari antara server, database, dan klien.
export const ZONA_WAKTU = "Asia/Jakarta";
export const LAMA_PINJAM_HARI = 7;
export const DENDA_PER_HARI = 1000;

export function hariIni(): string {
  // locale "en-CA" menghasilkan format YYYY-MM-DD
  return new Intl.DateTimeFormat("en-CA", { timeZone: ZONA_WAKTU }).format(new Date());
}

function keUtc(tgl: string): number {
  const [y, m, d] = tgl.split("-").map(Number);
  return Date.UTC(y, m - 1, d);
}

export function tambahHari(tgl: string, hari: number): string {
  const d = new Date(keUtc(tgl) + hari * 86_400_000);
  return d.toISOString().slice(0, 10);
}

// Selisih hari (b - a); positif bila b setelah a.
export function selisihHari(a: string, b: string): number {
  return Math.round((keUtc(b) - keUtc(a)) / 86_400_000);
}

export function hitungJatuhTempo(tanggalPinjam: string): string {
  return tambahHari(tanggalPinjam, LAMA_PINJAM_HARI);
}

// Denda Rp1.000 per hari terlambat (0 bila tepat waktu).
export function hitungDenda(jatuhTempo: string, tanggalKembali: string): number {
  return Math.max(0, selisihHari(jatuhTempo, tanggalKembali)) * DENDA_PER_HARI;
}

export function apakahTerlambat(status: string, jatuhTempo: string): boolean {
  return status === "dipinjam" && selisihHari(jatuhTempo, hariIni()) > 0;
}
