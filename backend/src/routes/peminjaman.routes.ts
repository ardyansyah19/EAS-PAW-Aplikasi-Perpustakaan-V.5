import { Router } from "express";
import * as c from "../controllers/peminjaman.controller";
import { authMiddleware } from "../middlewares/auth.middleware";
import { role } from "../middlewares/role.middleware";
import { validate } from "../middlewares/validate.middleware";
import { idParamSchema } from "../schemas/common.schema";
import { peminjamanCreateSchema, pengembalianSchema } from "../schemas/peminjaman.schema";

const r = Router();
r.use(authMiddleware);
r.get("/", c.list); // admin: semua; mahasiswa: miliknya (di controller)
r.get("/:id", validate({ params: idParamSchema }), c.detail);
r.post("/", role("admin"), validate({ body: peminjamanCreateSchema }), c.create);
r.put("/:id", role("admin"), validate({ params: idParamSchema, body: pengembalianSchema }), c.kembalikan);
export default r;
