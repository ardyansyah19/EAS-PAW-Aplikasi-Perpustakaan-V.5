import type { Response } from "express";

// Pembantu envelope { success, data, message }.
export function ok<T>(res: Response, data: T, message?: string, extra: Record<string, unknown> = {}) {
  return res.status(200).json({ success: true, ...(message ? { message } : {}), data, ...extra });
}

export function created<T>(res: Response, data: T, message?: string) {
  return res.status(201).json({ success: true, ...(message ? { message } : {}), data });
}
