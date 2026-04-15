import { NextResponse } from "next/server";
import { Prisma } from "@prisma/client";
import { prisma } from "@/lib/prisma";
import { getSession } from "@/lib/auth";
import { createReservationSchema } from "@/lib/validators";

export const runtime = "nodejs";

const SLOT_HOURS = 2;

/**
 * GET /api/reservations?mine=1 — current user's reservations (most recent first).
 */
export async function GET(req: Request) {
  const session = await getSession();
  if (!session) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }
  const url = new URL(req.url);
  const mine = url.searchParams.get("mine");

  if (!mine) {
    return NextResponse.json({ error: "Missing 'mine' filter" }, { status: 400 });
  }

  const reservations = await prisma.reservation.findMany({
    where: { userId: Number(session.sub) },
    orderBy: { createdAt: "desc" },
    take: 50,
    include: { parking: true },
  });

  return NextResponse.json({ reservations });
}

/**
 * POST /api/reservations — create a reservation.
 *
 * Conflict safety:
 *  - Wrapped in a Serializable transaction.
 *  - Explicit `SELECT ... FOR UPDATE` on the parking_spaces row to serialize
 *    concurrent bookings for the same spot.
 *  - Overlap check uses the standard (startA < endB AND endA > startB) rule.
 *  - Rejects if the user already has PENDING or ACTIVE reservation.
 */
export async function POST(req: Request) {
  const session = await getSession();
  if (!session) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const body = await req.json().catch(() => null);
  const parsed = createReservationSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: "Invalid input", details: parsed.error.flatten() },
      { status: 400 },
    );
  }

  const userId = Number(session.sub);
  const parkingId = parsed.data.parkingId;
  const startTime = new Date(parsed.data.startTime);
  if (Number.isNaN(startTime.getTime())) {
    return NextResponse.json({ error: "Invalid start time" }, { status: 400 });
  }

  // No bookings in the past (allow tiny clock-skew buffer: 1 min).
  const now = new Date();
  if (startTime.getTime() < now.getTime() - 60_000) {
    return NextResponse.json(
      { error: "Start time must be in the future" },
      { status: 400 },
    );
  }

  const endTime = new Date(startTime.getTime() + SLOT_HOURS * 60 * 60 * 1000);

  // Load the user (to check payment status + block state).
  const user = await prisma.user.findUnique({ where: { id: userId } });
  if (!user) {
    return NextResponse.json({ error: "User not found" }, { status: 404 });
  }
  if (user.isBlocked) {
    return NextResponse.json(
      { error: "Your account is blocked from booking." },
      { status: 403 },
    );
  }
  if (!user.paymentStatus) {
    return NextResponse.json(
      { error: "Semester parking fee not confirmed by admin." },
      { status: 403 },
    );
  }
  if (!user.vehicleNumber) {
    return NextResponse.json(
      { error: "Register your vehicle number in Profile first." },
      { status: 400 },
    );
  }

  try {
    const reservation = await prisma.$transaction(
      async (tx) => {
        // Lock the target parking row so concurrent bookings serialize.
        const locked = await tx.$queryRaw<
          Array<{ id: string; is_active: boolean }>
        >`SELECT id, is_active FROM parking_spaces WHERE id = ${parkingId} FOR UPDATE`;

        if (locked.length === 0) {
          throw new ReservationError("NOT_FOUND", "Parking spot not found");
        }
        if (!locked[0].is_active) {
          throw new ReservationError(
            "INACTIVE",
            "Parking spot is currently unavailable",
          );
        }

        // Reject if the user already has an active or pending reservation.
        const existing = await tx.reservation.findFirst({
          where: {
            userId,
            status: { in: ["PENDING", "ACTIVE"] },
          },
        });
        if (existing) {
          throw new ReservationError(
            "ALREADY_ACTIVE",
            "You already have an active reservation. Cancel it before booking another.",
          );
        }

        // Overlap check: (startA < endB) AND (endA > startB).
        const conflict = await tx.reservation.findFirst({
          where: {
            parkingId,
            status: { in: ["PENDING", "ACTIVE"] },
            startTime: { lt: endTime },
            endTime: { gt: startTime },
          },
        });
        if (conflict) {
          throw new ReservationError(
            "CONFLICT",
            "This spot is already reserved for that time window.",
          );
        }

        return tx.reservation.create({
          data: {
            userId,
            parkingId,
            startTime,
            endTime,
            status: "ACTIVE",
          },
          include: { parking: true },
        });
      },
      { isolationLevel: Prisma.TransactionIsolationLevel.Serializable },
    );

    return NextResponse.json({ reservation }, { status: 201 });
  } catch (err) {
    if (err instanceof ReservationError) {
      const status =
        err.code === "NOT_FOUND"
          ? 404
          : err.code === "CONFLICT" || err.code === "ALREADY_ACTIVE"
          ? 409
          : err.code === "INACTIVE"
          ? 403
          : 400;
      return NextResponse.json(
        { error: err.message, code: err.code },
        { status },
      );
    }
    // Serializable-isolation race losers resurface as P2034 ("transaction conflict, retry").
    if (
      err instanceof Prisma.PrismaClientKnownRequestError &&
      err.code === "P2034"
    ) {
      return NextResponse.json(
        { error: "Booking was just taken. Please try again." },
        { status: 409 },
      );
    }
    console.error("reservation create error", err);
    return NextResponse.json(
      { error: "Internal error" },
      { status: 500 },
    );
  }
}

class ReservationError extends Error {
  constructor(
    public code: "NOT_FOUND" | "INACTIVE" | "ALREADY_ACTIVE" | "CONFLICT",
    message: string,
  ) {
    super(message);
  }
}
