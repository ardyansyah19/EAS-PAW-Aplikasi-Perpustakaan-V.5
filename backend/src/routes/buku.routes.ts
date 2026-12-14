import { Router } from "express";
import * as c from "../controllers/buku.controller";
import { authMiddleware } from "../middlewares/auth.middleware";
import { role } from "../middlewares/role.middleware";
import { validate } from "../middlewares/validate.middleware";
import { bukuBodySchema, bukuQuerySchema } from "../schemas/buku.schema";
import { idParamSchema } from "../schemas/common.schema";

const r = Router();
// Publik (K-1)
r.get("/", validate({ query: bukuQuerySchema }), c.list);
r.get("/:id", validate({ params: idParamSchema }), c.detail);
// Admin
r.post("/", authMiddleware, role("admin"), validate({ body: bukuBodySchema }), c.create);
r.put("/:id", authMiddleware, role("admin"), validate({ params: idParamSchema, body: bukuBodySchema }), c.update);
r.delete("/:id", authMiddleware, role("admin"), validate({ params: idParamSchema }), c.remove);
export default r;
