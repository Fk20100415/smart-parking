import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { getSession } from "@/lib/auth";

export const runtime = "nodejs";

/**
 * GET /api/parking/spaces?at=<ISO>
 * Returns each parking space with its reservation status at the requested
 * timestamp (defaults to "now"). A space is considered "reserved" if there is
 * any PENDING or ACTIVE reservation whose [startTime, endTime] interval covers
 * the requested timestamp.
 */
export async function GET(req: Request) {
  const session = await getSession();
  if (!session) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const url = new URL(req.url);
  const atParam = url.searchParams.get("at");
  const at = atParam ? new Date(atParam) : new Date();
  if (Number.isNaN(at.getTime())) {
    return NextResponse.json({ error: "Invalid 'at' timestamp" }, { status: 400 });
  }

  const [spaces, reservations] = await Promise.all([
    prisma.parkingSpace.findMany({ orderBy: { id: "asc" } }),
    prisma.reservation.findMany({
      where: {
        status: { in: ["PENDING", "ACTIVE"] },
        startTime: { lte: at },
        endTime: { gt: at },
      },
      select: { parkingId: true, userId: true },
    }),
  ]);

  // Numeric sort so P2 < P10 instead of lexicographic.
  spaces.sort((a, b) => parseInt(a.id.slice(1)) - parseInt(b.id.slice(1)));

  const byParking = new Map<string, number>();
  for (const r of reservations) byParking.set(r.parkingId, r.userId);

  const myId = Number(session.sub);
  const result = spaces.map((s) => {
    const holder = byParking.get(s.id);
    return {
      id: s.id,
      zone: s.locationZone,
      isActive: s.isActive,
      status: !s.isActive
        ? "inactive"
        : holder === undefined
        ? "free"
        : holder === myId
        ? "mine"
        : "reserved",
    };
  });

  return NextResponse.json({
    at: at.toISOString(),
    spaces: result,
  });
}
