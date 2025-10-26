// backend/src/routes/venues.ts
import { Router } from "express";
import { PrismaClient } from "@prisma/client";
import type { Request } from "express";

const prisma = new PrismaClient();
const router = Router();

function absoluteUrl(pathOrUrl: string, req: Request) {
  if (!pathOrUrl) return pathOrUrl;
  if (/^https?:\/\//i.test(pathOrUrl)) return pathOrUrl;
  const origin = (process.env.APP_ORIGIN || `${req.protocol}://${req.get("host")}`).replace(/\/$/, "");
  return `${origin}${pathOrUrl.startsWith("/") ? "" : "/"}${pathOrUrl}`;
}

// GET /api/venues
router.get("/", async (req, res) => {
  try {
    const venues = await prisma.venue.findMany({
      orderBy: { name: "asc" },
      include: { images: true },
    });
    const payload = venues.map(v => ({
      ...v,
      images: (v.images || []).map(img => ({ ...img, url: absoluteUrl(img.url, req) })),
    }));
    res.json(payload);
  } catch (e) {
    console.error(e);
    res.status(500).json({ error: "Failed to list venues" });
  }
});

// GET /api/venues/:id
router.get("/:id", async (req, res) => {
  try {
    const v = await prisma.venue.findUnique({
      where: { id: req.params.id },
      include: { images: true },
    });
    if (!v) return res.status(404).json({ error: "Not found" });
    const payload = {
      ...v,
      images: (v.images || []).map(img => ({ ...img, url: absoluteUrl(img.url, req) })),
    };
    res.json(payload);
  } catch (e) {
    console.error(e);
    res.status(500).json({ error: "Failed to fetch venue" });
  }
});

// POST /api/venues (must return JSON with id)
router.post("/", async (req, res) => {
  try {
    const { name, type, address, description } = req.body;
    const venue = await prisma.venue.create({ data: { name, type, address, description } });
    res.status(201).json(venue);
  } catch (e) {
    console.error(e);
    res.status(500).json({ error: "Failed to create venue" });
  }
});

// PUT /api/venues/:id
router.put("/:id", async (req, res) => {
  try {
    const { name, type, address, description } = req.body;
    const venue = await prisma.venue.update({
      where: { id: req.params.id },
      data: { name, type, address, description },
      include: { images: true },
    });
    res.json({
      ...venue,
      images: (venue.images || []).map(img => ({ ...img, url: absoluteUrl(img.url, req) })),
    });
  } catch (e) {
    console.error(e);
    res.status(500).json({ error: "Failed to update venue" });
  }
});

// DELETE /api/venues/:id
router.delete("/:id", async (req, res) => {
  try {
    await prisma.venue.delete({ where: { id: req.params.id } });
    res.status(204).end();
  } catch (e) {
    console.error(e);
    res.status(500).json({ error: "Failed to delete venue" });
  }
});

export default router;
