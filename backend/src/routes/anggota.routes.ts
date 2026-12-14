import { Router } from "express";
import * as c from "../controllers/anggota.controller";
import { authMiddleware } from "../middlewares/auth.middleware";
import { role } from "../middlewares/role.middleware";
import { validate } from "../middlewares/validate.middleware";
import { anggotaCreateSchema, anggotaUpdateSchema } from "../schemas/anggota.schema";
import { idParamSchema } from "../schemas/common.schema";

const r = Router();
r.use(authMiddleware, role("admin")); // seluruh rute anggota hanya admin
r.get("/", c.list);
r.get("/:id", validate({ params: idParamSchema }), c.detail);
r.post("/", validate({ body: anggotaCreateSchema }), c.create);
r.put("/:id", validate({ params: idParamSchema, body: anggotaUpdateSchema }), c.update);
r.delete("/:id", validate({ params: idParamSchema }), c.remove);
export default r;
