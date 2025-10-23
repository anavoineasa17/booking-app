import { Router } from "express";
import { PrismaClient } from "@prisma/client";
import multer from "multer";
import path from "path";
import fs from "fs";

const prisma = new PrismaClient();
const router = Router();

const UPLOAD_ROOT = path.join(process.cwd(), "public", "uploads");
function ensureDir(p: string) {
  if (!fs.existsSync(p)) fs.mkdirSync(p, { recursive: true });
}

const storage = multer.diskStorage({
  destination: (req, _file, cb) => {
    const type = String(req.body?.targetType || "misc").toLowerCase();
    const folder =
      type === "venue" ? "venues" :
      type === "room"  ? "rooms"  :
      type === "event" ? "events" : "misc";
    const dir = path.join(UPLOAD_ROOT, folder);
    ensureDir(dir);
    cb(null, dir);
  },
  filename: (_req, file, cb) => {
    const safe = file.originalname.replace(/[^\w.\-]/g, "_");
    cb(null, `${Date.now()}_${safe}`);
  },
});

const upload = multer({ storage });

function urlFromAbs(abs: string) {
  const rel = abs.replace(UPLOAD_ROOT, "").replace(/\\/g, "/");
  return `/uploads${rel}`;
}
function absFromUrl(url: string) {
  const clean = url.replace(/^\/+/, "");
  const abs = path.join(process.cwd(), "public", clean);
  const normalized = path.normalize(abs);
  if (!normalized.startsWith(UPLOAD_ROOT)) return null;
  return normalized;
}

/** GET /api/images – list all images with their owners */
router.get("/", async (_req, res) => {
  try {
    const images = await prisma.image.findMany({
      orderBy: { createdAt: "desc" },
      include: {
        venue: { select: { id: true, name: true } },
        room:  { select: { id: true, name: true, venue: { select: { id: true, name: true } } } },
        event: { select: { id: true, title: true } },
      },
    });
    res.json(images);
  } catch (e) {
    console.error("GET /images failed:", e);
    res.status(500).json({ error: "Failed to list images" });
  }
});

/** POST /api/images/upload – attach to venue/room/event */
router.post("/upload", upload.single("file"), async (req, res) => {
  try {
    const file = req.file;
    if (!file) return res.status(400).json({ error: "Missing file" });

    const targetType = String(req.body.targetType || "").toLowerCase();
    const targetId   = String(req.body.targetId || "");

    const data: any = { url: urlFromAbs(file.path) };
    if (targetType === "venue") data.venueId = targetId;
    else if (targetType === "room") data.roomId = targetId;
    else if (targetType === "event") data.eventId = targetId;

    const img = await prisma.image.create({ data });
    res.status(201).json(img);
  } catch (e) {
    console.error("POST /images/upload failed:", e);
    res.status(500).json({ error: "Upload failed" });
  }
});

/** DELETE /api/images/:id – remove row and local file */
router.delete("/:id", async (req, res) => {
  try {
    const img = await prisma.image.findUnique({ where: { id: req.params.id } });
    if (!img) return res.status(404).json({ error: "Not found" });

    if (img.url?.startsWith("/uploads/")) {
      const abs = absFromUrl(img.url);
      if (abs && fs.existsSync(abs)) { try { fs.unlinkSync(abs); } catch {} }
    }
    await prisma.image.delete({ where: { id: req.params.id } });
    res.status(204).end();
  } catch (e) {
    console.error("DELETE /images/:id failed:", e);
    res.status(500).json({ error: "Delete failed" });
  }
});

export default router;
