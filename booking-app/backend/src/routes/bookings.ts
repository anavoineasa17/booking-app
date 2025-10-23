// backend/src/routes/bookings.ts
import { Router } from "express";
import { PrismaClient } from "@prisma/client";

const prisma = new PrismaClient();
const router = Router();

// GET /api/bookings
router.get("/", async (_req, res) => {
  try {
    const rows = await prisma.booking.findMany({
      orderBy: { createdAt: "desc" },
      include: {
        user: { select: { id: true, email: true, name: true } },
        event: { select: { id: true, title: true, startsAt: true, endsAt: true } },
      },
    });
    res.json(rows);
  } catch (e) {
    console.error("GET /bookings failed:", e);
    res.status(500).json({ error: "Failed to fetch bookings" });
  }
});

// POST /api/bookings
router.post("/", async (req, res) => {
  try {
    const { userId, eventId, quantity, status } = req.body;
    const row = await prisma.booking.create({
      data: {
        userId,
        eventId,
        quantity: Number(quantity || 1),
        status: status || "CONFIRMED",
      },
    });
    res.status(201).json(row);
  } catch (e) {
    console.error("POST /bookings failed:", e);
    res.status(500).json({ error: "Failed to create booking" });
  }
});

// DELETE /api/bookings/:id
router.delete("/:id", async (req, res) => {
  try {
    await prisma.booking.delete({ where: { id: req.params.id } });
    res.status(204).end();
  } catch (e) {
    console.error("DELETE /bookings/:id failed:", e);
    res.status(500).json({ error: "Failed to delete booking" });
  }
});

export default router;
