// JWT + cookie helpers. Uses `jose` so the same module works in both Node
// (API routes) and Edge (middleware) runtimes.

import { SignJWT, jwtVerify, type JWTPayload } from "jose";
import { cookies } from "next/headers";
import type { Role } from "@prisma/client";

export const AUTH_COOKIE = "sp_session";
const ONE_DAY_SECONDS = 60 * 60 * 24;

export interface SessionPayload extends JWTPayload {
  sub: string; // user id (as string)
  uid: string; // university id
  role: Role;
  name: string;
}

function getSecretKey(): Uint8Array {
  const secret = process.env.JWT_SECRET;
  if (!secret || secret.length < 16) {
    throw new Error(
      "JWT_SECRET is missing or too short — set it in your environment (>= 16 chars).",
    );
  }
  return new TextEncoder().encode(secret);
}

export async function signSession(
  payload: Omit<SessionPayload, "iat" | "exp">,
): Promise<string> {
  return new SignJWT(payload)
    .setProtectedHeader({ alg: "HS256" })
    .setIssuedAt()
    .setExpirationTime("24h")
    .sign(getSecretKey());
}

export async function verifySession(
  token: string | undefined,
): Promise<SessionPayload | null> {
  if (!token) return null;
  try {
    const { payload } = await jwtVerify<SessionPayload>(token, getSecretKey());
    return payload;
  } catch {
    return null;
  }
}

/** Server-side: read the session from the request cookie (App Router). */
export async function getSession(): Promise<SessionPayload | null> {
  const store = cookies();
  const token = store.get(AUTH_COOKIE)?.value;
  return verifySession(token);
}

/** Sets the session cookie on a Response. */
export function buildSessionCookie(token: string): string {
  const parts = [
    `${AUTH_COOKIE}=${token}`,
    "Path=/",
    "HttpOnly",
    "SameSite=Lax",
    `Max-Age=${ONE_DAY_SECONDS}`,
  ];
  if (process.env.NODE_ENV === "production") parts.push("Secure");
  return parts.join("; ");
}

export function buildClearCookie(): string {
  const parts = [
    `${AUTH_COOKIE}=`,
    "Path=/",
    "HttpOnly",
    "SameSite=Lax",
    "Max-Age=0",
  ];
  if (process.env.NODE_ENV === "production") parts.push("Secure");
  return parts.join("; ");
}
