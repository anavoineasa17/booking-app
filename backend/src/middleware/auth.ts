import { Request, Response, NextFunction } from "express";
import jwt from "jsonwebtoken";

export type JwtUser = { sub: string; email: string; role?: string };

export function requireAuth(req: Request, res: Response, next: NextFunction) {
  const header = req.headers.authorization;
  if (!header?.startsWith("Bearer ")) return res.status(401).json({ error: "Unauthorized" });
  try {
    const token = header.slice(7);
    const payload = jwt.verify(token, process.env.JWT_SECRET!) as JwtUser;
    (req as any).user = payload;
    next();
  } catch {
    res.status(401).json({ error: "Invalid token" });
  }
}

export function requireAdmin(req: Request, res: Response, next: NextFunction) {
  const u = (req as any).user as JwtUser | undefined;
  if (!u || u.role !== "ADMIN") return res.status(403).json({ error: "Forbidden" });
  next();
}
