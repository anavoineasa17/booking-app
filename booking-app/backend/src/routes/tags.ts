import { Router } from "express";
import { PrismaClient } from "@prisma/client";

const prisma = new PrismaClient();
const router = Router();

// GET /api/tags
router.get("/", async (_req, res) => {
  try {
    const tags = await prisma.tag.findMany({ orderBy: { name: "asc" } });
    res.json(tags);
  } catch (e) {
    console.error(e);
    res.status(500).json({ error: "Failed to list tags" });
  }
});

// POST /api/tags  { name }
router.post("/", async (req, res) => {
  try {
    const { name } = req.body as { name: string };
    const tag = await prisma.tag.create({ data: { name } });
    res.status(201).json(tag);
  } catch (e) {
    console.error(e);
    res.status(500).json({ error: "Failed to create tag" });
  }
});

// DELETE /api/tags/:id
router.delete("/:id", async (req, res) => {
  try {
    await prisma.tag.delete({ where: { id: req.params.id } });
    res.status(204).end();
  } catch (e) {
    console.error(e);
    res.status(500).json({ error: "Failed to delete tag" });
  }
});

export default router;
