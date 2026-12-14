import { Router } from "express";
import { ok } from "../utils/response";
import anggotaRoutes from "./anggota.routes";
import authRoutes from "./auth.routes";
import bukuRoutes from "./buku.routes";
import dashboardRoutes from "./dashboard.routes";
import peminjamanRoutes from "./peminjaman.routes";

const r = Router();
r.get("/health", (_req, res) => ok(res, { status: "ok", waktu: new Date().toISOString() }, "Server berjalan"));
r.use("/auth", authRoutes);
r.use("/buku", bukuRoutes);
r.use("/anggota", anggotaRoutes);
r.use("/peminjaman", peminjamanRoutes);
r.use("/dashboard", dashboardRoutes);
export default r;
