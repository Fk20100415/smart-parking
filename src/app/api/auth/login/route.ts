import { NextResponse } from "next/server";
import bcrypt from "bcryptjs";
import { prisma } from "@/lib/prisma";
import { loginSchema } from "@/lib/validators";
import { buildSessionCookie, signSession } from "@/lib/auth";

export const runtime = "nodejs";

export async function POST(req: Request) {
  const body = await req.json().catch(() => null);
  const parsed = loginSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ error: "Invalid input" }, { status: 400 });
  }

  const { universityId, password } = parsed.data;
  const user = await prisma.user.findUnique({ where: { universityId } });
  if (!user) {
    return NextResponse.json(
      { error: "Invalid university ID or password" },
      { status: 401 },
    );
  }

  const ok = await bcrypt.compare(password, user.passwordHash);
  if (!ok) {
    return NextResponse.json(
      { error: "Invalid university ID or password" },
      { status: 401 },
    );
  }

  if (user.isBlocked) {
    return NextResponse.json(
      { error: "Your account has been blocked. Contact admin." },
      { status: 403 },
    );
  }

  const token = await signSession({
    sub: String(user.id),
    uid: user.universityId,
    role: user.role,
    name: user.name,
  });

  return new NextResponse(
    JSON.stringify({
      user: {
        id: user.id,
        universityId: user.universityId,
        name: user.name,
        role: user.role,
        paymentStatus: user.paymentStatus,
        vehicleNumber: user.vehicleNumber,
      },
    }),
    {
      status: 200,
      headers: {
        "Content-Type": "application/json",
        "Set-Cookie": buildSessionCookie(token),
      },
    },
  );
}
