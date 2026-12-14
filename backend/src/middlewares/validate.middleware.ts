import type { NextFunction, Request, Response } from "express";
import type { ZodType } from "zod";

interface Skema {
  body?: ZodType;
  params?: ZodType;
  query?: ZodType;
}

// Menjalankan skema Zod; hasil parse (sudah dibersihkan/dikonversi) menggantikan input asli.
// ZodError dilempar ke error handler (400). Express 5: req.query berupa getter, jadi ditimpa lewat defineProperty.
export function validate(skema: Skema) {
  return (req: Request, _res: Response, next: NextFunction) => {
    try {
      if (skema.params) req.params = skema.params.parse(req.params) as Request["params"];
      if (skema.query) {
        const hasil = skema.query.parse(req.query);
        Object.defineProperty(req, "query", { value: hasil, writable: true, configurable: true, enumerable: true });
      }
      if (skema.body) req.body = skema.body.parse(req.body ?? {});
      next();
    } catch (e) {
      next(e);
    }
  };
}
