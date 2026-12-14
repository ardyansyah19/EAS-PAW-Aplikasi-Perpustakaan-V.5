import { Router } from "express";
import * as c from "../controllers/auth.controller";
import { authMiddleware } from "../middlewares/auth.middleware";
import { validate } from "../middlewares/validate.middleware";
import { loginSchema, registerSchema, updateProfilSchema } from "../schemas/auth.schema";

const r = Router();
r.post("/register", validate({ body: registerSchema }), c.register);
r.post("/login", validate({ body: loginSchema }), c.login);
r.get("/me", authMiddleware, c.me);
r.put("/me", authMiddleware, validate({ body: updateProfilSchema }), c.updateMe);
export default r;
