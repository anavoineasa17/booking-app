import { Router } from "express";
import { PrismaClient } from "@prisma/client";

const prisma = new PrismaClient();
const router = Router();

/**
 * GET /api/events
 * returns events with room, images and tags
 */
router.get("/", async (_req, res) => {
  try {
    const events = await prisma.event.findMany({
      orderBy: { startsAt: "asc" },
      include: {
        room: { select: { id: true, name: true, venue: { select: { id: true, name: true } } } },
        images: true,
        tags: { select: { id: true, name: true } },
      },
    });
    res.json(events);
  } catch (e) {
    console.error("GET /events failed:", e);
    res.status(500).json({ error: "Failed to load events" });
  }
});

/**
 * POST /api/events
 * body: { roomId, title, description?, startsAt, endsAt, tagIds?: string[] }
 */
router.post("/", async (req, res) => {
  try {
    const { roomId, title, description, startsAt, endsAt, tagIds } = req.body as {
      roomId: string;
      title: string;
      description?: string;
      startsAt: string; // ISO from <input type="datetime-local">
      endsAt: string;
      tagIds?: string[];
    };

    const created = await prisma.event.create({
      data: {
        roomId,
        title,
        description: description ?? "",
        startsAt: new Date(startsAt),
        endsAt: new Date(endsAt),
        ...(Array.isArray(tagIds) && tagIds.length
          ? { tags: { connect: tagIds.map((id) => ({ id })) } }
          : {}),
      },
      include: {
        room: { select: { id: true, name: true, venue: { select: { id: true, name: true } } } },
        images: true,
        tags: { select: { id: true, name: true } },
      },
    });

    res.status(201).json(created);
  } catch (e) {
    console.error("POST /events failed:", e);
    res.status(500).json({ error: "Failed to create event" });
  }
});

/**
 * PUT /api/events/:id
 * Replaces tag set with provided tagIds
 */
router.put("/:id", async (req, res) => {
  try {
    const { roomId, title, description, startsAt, endsAt, tagIds } = req.body as {
      roomId: string;
      title: string;
      description?: string;
      startsAt: string;
      endsAt: string;
      tagIds?: string[];
    };

    const data: any = {
      roomId,
      title,
      description: description ?? "",
      startsAt: new Date(startsAt),
      endsAt: new Date(endsAt),
    };

    if (Array.isArray(tagIds)) {
      // replace all tags with given set
      data.tags = { set: tagIds.map((id) => ({ id })) };
    }

    const updated = await prisma.event.update({
      where: { id: req.params.id },
      data,
      include: {
        room: { select: { id: true, name: true, venue: { select: { id: true, name: true } } } },
        images: true,
        tags: { select: { id: true, name: true } },
      },
    });

    res.json(updated);
  } catch (e) {
    console.error("PUT /events/:id failed:", e);
    res.status(500).json({ error: "Failed to save event" });
  }
});

/**
 * DELETE /api/events/:id
 */
router.delete("/:id", async (req, res) => {
  try {
    await prisma.event.delete({ where: { id: req.params.id } });
    res.status(204).end();
  } catch (e) {
    console.error("DELETE /events/:id failed:", e);
    res.status(500).json({ error: "Failed to delete event" });
  }
});

export default router;
