import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { getSession } from "@/lib/auth";
import { vehicleSchema } from "@/lib/validators";

export const runtime = "nodejs";

/**
 * PATCH /api/me/vehicle — set/update the user's vehicle number.
 * Per spec §3.4: cannot change while the user has an active/pending reservation.
 */
export async function PATCH(req: Request) {
  const session = await getSession();
  if (!session) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const body = await req.json().catch(() => null);
  const parsed = vehicleSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: "Invalid vehicle number" },
      { status: 400 },
    );
  }

  const userId = Number(session.sub);
  const active = await prisma.reservation.findFirst({
    where: { userId, status: { in: ["PENDING", "ACTIVE"] } },
  });
  if (active) {
    return NextResponse.json(
      {
        error:
          "You have an active reservation. Cancel it before changing your vehicle.",
      },
      { status: 409 },
    );
  }

  const user = await prisma.user.update({
    where: { id: userId },
    data: { vehicleNumber: parsed.data.vehicleNumber },
    select: {
      id: true,
      universityId: true,
      name: true,
      role: true,
      vehicleNumber: true,
      paymentStatus: true,
    },
  });

  return NextResponse.json({ user });
}
