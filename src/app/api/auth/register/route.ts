import { NextResponse } from "next/server";
import bcrypt from "bcryptjs";
import { prisma } from "@/lib/prisma";
import { registerSchema } from "@/lib/validators";
import { buildSessionCookie, signSession } from "@/lib/auth";

export const runtime = "nodejs";

export async function POST(req: Request) {
  const body = await req.json().catch(() => null);
  const parsed = registerSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: "Invalid input", details: parsed.error.flatten() },
      { status: 400 },
    );
  }

  const { universityId, name, password, role } = parsed.data;

  const existing = await prisma.user.findUnique({ where: { universityId } });
  if (existing) {
    return NextResponse.json(
      { error: "University ID is already registered" },
      { status: 409 },
    );
  }

  const passwordHash = await bcrypt.hash(password, 10);

  const user = await prisma.user.create({
    data: {
      universityId,
      name,
      passwordHash,
      role,
      // Professors are free; students must have payment activated by an admin.
      paymentStatus: role === "PROFESSOR",
    },
  });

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
      },
    }),
    {
      status: 201,
      headers: {
        "Content-Type": "application/json",
        "Set-Cookie": buildSessionCookie(token),
      },
    },
  );
}
