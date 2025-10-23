import { Router, Request } from "express";
import { PrismaClient } from "@prisma/client";

const prisma = new PrismaClient();
const router = Router();

function absoluteUrl(pathOrUrl: string, req: Request) {
  if (!pathOrUrl) return pathOrUrl;
  if (/^https?:\/\//i.test(pathOrUrl)) return pathOrUrl;
  const origin = (process.env.APP_ORIGIN || `${req.protocol}://${req.get("host")}`).replace(/\/$/, "");
  return `${origin}${pathOrUrl.startsWith("/") ? "" : "/"}${pathOrUrl}`;
}

/**
 * GET /api/rooms
 * Returns rooms with images and their venue (id + name)
 */
router.get("/", async (req, res) => {
  try {
    const rooms = await prisma.room.findMany({
      orderBy: { name: "asc" },
      include: {
        images: true,
        venue: { select: { id: true, name: true } },
      },
    });
    const payload = rooms.map(r => ({
      ...r,
      images: (r.images || []).map(img => ({ ...img, url: absoluteUrl(img.url, req) })),
    }));
    res.json(payload);
  } catch (e) {
    console.error(e);
    res.status(500).json({ error: "Failed to list rooms" });
  }
});

/**
 * GET /api/rooms/:id
 */
router.get("/:id", async (req, res) => {
  try {
    const r = await prisma.room.findUnique({
      where: { id: req.params.id },
      include: {
        images: true,
        venue: { select: { id: true, name: true } },
      },
    });
    if (!r) return res.status(404).json({ error: "Not found" });
    res.json({
      ...r,
      images: (r.images || []).map(img => ({ ...img, url: absoluteUrl(img.url, req) })),
    });
  } catch (e) {
    console.error(e);
    res.status(500).json({ error: "Failed to fetch room" });
  }
});

/**
 * POST /api/rooms
 * Body: { venueId: string, name: string, capacity: number }
 * Returns created room JSON (id included)
 */
router.post("/", async (req, res) => {
  try {
    const { venueId, name, capacity } = req.body;
    const room = await prisma.room.create({
      data: { venueId, name, capacity: Number(capacity || 0) },
    });
    res.status(201).json(room);
  } catch (e) {
    console.error(e);
    res.status(500).json({ error: "Failed to create room" });
  }
});

/**
 * PUT /api/rooms/:id
 * Body: { venueId, name, capacity }
 */
router.put("/:id", async (req, res) => {
  try {
    const { venueId, name, capacity } = req.body;
    const room = await prisma.room.update({
      where: { id: req.params.id },
      data: { venueId, name, capacity: Number(capacity || 0) },
      include: {
        images: true,
        venue: { select: { id: true, name: true } },
      },
    });
    res.json({
      ...room,
      images: (room.images || []).map(img => ({ ...img, url: absoluteUrl(img.url, req) })),
    });
  } catch (e) {
    console.error(e);
    res.status(500).json({ error: "Failed to update room" });
  }
});

/**
 * DELETE /api/rooms/:id
 */
router.delete("/:id", async (req, res) => {
  try {
    await prisma.room.delete({ where: { id: req.params.id } });
    res.status(204).end();
  } catch (e) {
    console.error(e);
    res.status(500).json({ error: "Failed to delete room" });
  }
});

export default router;
