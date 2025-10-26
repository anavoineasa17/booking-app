import { Router, Request, Response, NextFunction } from "express";
import { PrismaClient } from "@prisma/client";
import jwt from "jsonwebtoken";

const prisma = new PrismaClient();
const router = Router();

/* ---------------------- auth helpers ---------------------- */
type JwtUser = { id: string; email: string; role: "USER" | "ADMIN" };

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

function isAdmin(req: Request) {
  const u = (req as any).user as JwtUser | undefined;
  return u?.role === "ADMIN";
}
/* ---------------------------------------------------------- */

/**
 * GET /api/bookings
 * Admin: all bookings.
 * User: only own bookings.
 */
router.get("/", requireAuth, async (req, res) => {
  try {
    const me = (req as any).user as JwtUser;
    const where = isAdmin(req) ? {} : { userId: me.id };

    const bookings = await prisma.booking.findMany({
      where,
      orderBy: { createdAt: "desc" },
      include: {
        user: { select: { id: true, email: true, name: true } },
        event: {
          select: {
            id: true,
            title: true,
            startsAt: true,
            endsAt: true,
            room: {
              select: { id: true, name: true, venue: { select: { id: true, name: true } } },
            },
          },
        },
      },
    });

    res.json(bookings);
  } catch (e) {
    console.error("GET /bookings failed", e);
    res.status(500).json({ error: "Failed to load bookings" });
  }
});

/**
 * POST /api/bookings
 * body: { userId?, eventId, quantity, status? }
 * - Admin: can specify userId (defaults to self if omitted).
 * - User: userId is ignored; always their own id.
 */
router.post("/", requireAuth, async (req, res) => {
  try {
    const me = (req as any).user as JwtUser;

    const eventId: string = req.body?.eventId;
    const quantity: number = Math.max(1, Number(req.body?.quantity ?? 1));
    const status: string = req.body?.status || "CONFIRMED";

    if (!eventId) return res.status(400).json({ error: "eventId is required" });

    // pick the booking user
    const userId: string = isAdmin(req)
      ? (req.body?.userId || me.id)
      : me.id;

    // validate user & event exist
    const [user, event] = await Promise.all([
      prisma.user.findUnique({ where: { id: userId } }),
      prisma.event.findUnique({
        where: { id: eventId },
        include: { room: { select: { id: true, capacity: true } } },
      }),
    ]);
    if (!user) return res.status(404).json({ error: "User not found" });
    if (!event) return res.status(404).json({ error: "Event not found" });

    // OPTIONAL: enforce capacity (sum of quantities <= room.capacity)
    if (event.room?.capacity != null) {
      const agg = await prisma.booking.aggregate({
        where: { eventId },
        _sum: { quantity: true },
      });
      const already = agg._sum.quantity ?? 0;
      if (already + quantity > event.room.capacity) {
        return res.status(409).json({
          error: `Not enough capacity. Remaining: ${Math.max(
            0,
            event.room.capacity - already
          )}`,
        });
      }
    }

    // create booking (unique on [userId, eventId] in your schema)
    const created = await prisma.booking.create({
      data: { userId, eventId, quantity, status },
      include: {
        user: { select: { id: true, email: true, name: true } },
        event: {
          select: {
            id: true,
            title: true,
            startsAt: true,
            endsAt: true,
            room: { select: { id: true, name: true } },
          },
        },
      },
    });

    res.status(201).json(created);
  } catch (e: any) {
    // handle unique violation ([userId,eventId]) gracefully
    if (e?.code === "P2002") {
      return res
        .status(409)
        .json({ error: "You already have a booking for this event" });
    }
    console.error("POST /bookings failed", e);
    res.status(500).json({ error: "Failed to create booking" });
  }
});

/**
 * PATCH /api/bookings/:id
 * Admin can modify any booking; user can modify only own booking.
 */
router.patch("/:id", requireAuth, async (req, res) => {
  try {
    const me = (req as any).user as JwtUser;

    const booking = await prisma.booking.findUnique({ where: { id: req.params.id } });
    if (!booking) return res.status(404).json({ error: "Not found" });
    if (!isAdmin(req) && booking.userId !== me.id) {
      return res.status(403).json({ error: "Forbidden" });
    }

    const quantity = req.body?.quantity != null ? Math.max(1, Number(req.body.quantity)) : undefined;
    const status = req.body?.status as string | undefined;

    const updated = await prisma.booking.update({
      where: { id: req.params.id },
      data: { quantity, status },
    });

    res.json(updated);
  } catch (e) {
    console.error("PATCH /bookings/:id failed", e);
    res.status(500).json({ error: "Failed to update booking" });
  }
});

/**
 * DELETE /api/bookings/:id
 * Admin can delete any; user can delete only own.
 */
router.delete("/:id", requireAuth, async (req, res) => {
  try {
    const me = (req as any).user as JwtUser;

    const booking = await prisma.booking.findUnique({ where: { id: req.params.id } });
    if (!booking) return res.status(404).json({ error: "Not found" });
    if (!isAdmin(req) && booking.userId !== me.id) {
      return res.status(403).json({ error: "Forbidden" });
    }

    await prisma.booking.delete({ where: { id: req.params.id } });
    res.status(204).end();
  } catch (e) {
    console.error("DELETE /bookings/:id failed", e);
    res.status(500).json({ error: "Failed to delete booking" });
  }
});

export default router;
