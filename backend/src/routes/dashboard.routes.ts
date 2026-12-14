import { Router } from "express";
import * as c from "../controllers/dashboard.controller";
import { authMiddleware } from "../middlewares/auth.middleware";
import { role } from "../middlewares/role.middleware";

const r = Router();
r.get("/ringkasan", authMiddleware, role("admin"), c.ringkasan);
export default r;
