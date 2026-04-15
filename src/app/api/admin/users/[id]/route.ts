import { NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/prisma";
import { getSession } from "@/lib/auth";

export const runtime = "nodejs";

const patchSchema = z
  .object({
    paymentStatus: z.boolean().optional(),
    isBlocked: z.boolean().optional(),
  })
  .refine(
    (v) => v.paymentStatus !== undefined || v.isBlocked !== undefined,
    "Provide at least one field to update",
  );

export async function PATCH(
  req: Request,
  { params }: { params: { id: string } },
) {
  const session = await getSession();
  if (!session || session.role !== "ADMIN") {
    return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  }

  const id = Number(params.id);
  if (!Number.isFinite(id)) {
    return NextResponse.json({ error: "Invalid id" }, { status: 400 });
  }

  const body = await req.json().catch(() => null);
  const parsed = patchSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ error: "Invalid input" }, { status: 400 });
  }

  const user = await prisma.user.update({
    where: { id },
    data: parsed.data,
    select: {
      id: true,
      universityId: true,
      name: true,
      role: true,
      paymentStatus: true,
      isBlocked: true,
    },
  });

  return NextResponse.json({ user });
}
