import { NextResponse } from "next/server";
import { buildClearCookie } from "@/lib/auth";

export const runtime = "nodejs";

export async function POST() {
  return new NextResponse(JSON.stringify({ ok: true }), {
    status: 200,
    headers: {
      "Content-Type": "application/json",
      "Set-Cookie": buildClearCookie(),
    },
  });
}
