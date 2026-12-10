import type { Request, Response, NextFunction } from "express";
import jwt from "jsonwebtoken";

export interface AuthRequest extends Request { userId?: string; }

export function requireAuth(req: AuthRequest, res: Response, next: NextFunction) {
  try {
    const token = String(req.headers.authorization || "").replace(/^Bearer\s+/i, "");
    if (!token) return res.status(401).json({ success: false, message: "Authentication required." });
    const payload = jwt.verify(token, process.env.JWT_SECRET || "development-only-change-this-secret") as { id: string };
    req.userId = payload.id;
    next();
  } catch {
    res.status(401).json({ success: false, message: "Invalid or expired session." });
  }
}
