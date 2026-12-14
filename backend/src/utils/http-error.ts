// Galat bisnis/otorisasi dengan status HTTP; pesan aman ditampilkan ke klien.
export class HttpError extends Error {
  status: number;
  constructor(status: number, message: string) {
    super(message);
    this.name = "HttpError";
    this.status = status;
  }
}
