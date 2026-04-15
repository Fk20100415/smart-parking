import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { getSession } from "@/lib/auth";

export const runtime = "nodejs";

export async function GET() {
  const session = await getSession();
  if (!session || session.role !== "ADMIN") {
    return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  }

  const users = await prisma.user.findMany({
    orderBy: { createdAt: "desc" },
    select: {
      id: true,
      universityId: true,
      name: true,
      role: true,
      vehicleNumber: true,
      paymentStatus: true,
      isBlocked: true,
      createdAt: true,
    },
    take: 200,
  });

  return NextResponse.json({ users });
}
