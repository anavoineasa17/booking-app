import { Router, Request, Response, NextFunction } from "express";
import { PrismaClient } from "@prisma/client";
import jwt from "jsonwebtoken";

const prisma = new PrismaClient();
const router = Router();

/* ---------- auth helpers (use your own if you have them) ---------- */
type JwtUser = { id: string; email: string; role: string };

function requireAuth(req: Request, res: Response, next: NextFunction) {
  try {
    const hdr = req.header("Authorization") || "";
    const token = hdr.startsWith("Bearer ") ? hdr.slice(7) : "";
    if (!token) return res.status(401).json({ error: "Missing token" });

    const secret = process.env.JWT_SECRET || "dev_secret_change_me";
    const payload = jwt.verify(token, secret) as JwtUser;
    (req as any).user = payload;

    next();
  } catch {
    return res.status(401).json({ error: "Invalid token" });
  }
}

function requireAdmin(req: Request, res: Response, next: NextFunction) {
  const user = (req as any).user as JwtUser | undefined;
  if (!user) return res.status(401).json({ error: "Unauthenticated" });
  if (user.role !== "ADMIN") return res.status(403).json({ error: "Forbidden" });
  next();
}
/* ------------------------------------------------------------------ */

// GET /api/users (admin)
router.get("/", requireAuth, requireAdmin, async (_req, res) => {
  try {
    const users = await prisma.user.findMany({
      orderBy: { createdAt: "desc" },
      select: { id: true, email: true, name: true, role: true, createdAt: true },
    });
    res.json(users);
  } catch (e) {
    console.error("GET /users failed", e);
    res.status(500).json({ error: "Failed to load users" });
  }
});

// PATCH /api/users/:id (admin) { name?, role? }
router.patch("/:id", requireAuth, requireAdmin, async (req, res) => {
  try {
    const { name, role } = req.body as { name?: string; role?: "USER" | "ADMIN" };
    const data: any = {};
    if (typeof name === "string") data.name = name;
    if (role === "USER" || role === "ADMIN") data.role = role;

    const updated = await prisma.user.update({
      where: { id: req.params.id },
      data,
      select: { id: true, email: true, name: true, role: true, createdAt: true },
    });
    res.json(updated);
  } catch (e) {
    console.error("PATCH /users/:id failed", e);
    res.status(500).json({ error: "Failed to update user" });
  }
});

// DELETE /api/users/:id (admin) – cleans bookings first
router.delete("/:id", requireAuth, requireAdmin, async (req, res) => {
  try {
    const id = req.params.id;
    await prisma.booking.deleteMany({ where: { userId: id } });
    await prisma.user.delete({ where: { id } });
    res.status(204).end();
  } catch (e) {
    console.error("DELETE /users/:id failed", e);
    res.status(500).json({ error: "Failed to delete user" });
  }
});

export default router;
