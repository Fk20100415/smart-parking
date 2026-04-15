// Route protection using the JWT session cookie. Runs on Edge runtime.

import { NextResponse, type NextRequest } from "next/server";
import { AUTH_COOKIE, verifySession } from "@/lib/auth";

const PROTECTED_PREFIXES = [
  "/map",
  "/reserve",
  "/my-reservations",
  "/profile",
  "/admin",
];
const ADMIN_PREFIX = "/admin";
const AUTH_PAGES = ["/login", "/register"];

export async function middleware(req: NextRequest) {
  const { pathname } = req.nextUrl;

  const token = req.cookies.get(AUTH_COOKIE)?.value;
  const session = await verifySession(token);

  const isAuthPage = AUTH_PAGES.some(
    (p) => pathname === p || pathname.startsWith(`${p}/`),
  );
  const isProtected = PROTECTED_PREFIXES.some(
    (p) => pathname === p || pathname.startsWith(`${p}/`),
  );

  // Signed-in users visiting /login or /register → send to map.
  if (session && isAuthPage) {
    const url = req.nextUrl.clone();
    url.pathname = "/map";
    return NextResponse.redirect(url);
  }

  // Guests visiting a protected page → send to login.
  if (!session && isProtected) {
    const url = req.nextUrl.clone();
    url.pathname = "/login";
    url.searchParams.set("next", pathname);
    return NextResponse.redirect(url);
  }

  // Non-admins visiting /admin → bounce to map.
  if (
    session &&
    session.role !== "ADMIN" &&
    pathname.startsWith(ADMIN_PREFIX)
  ) {
    const url = req.nextUrl.clone();
    url.pathname = "/map";
    return NextResponse.redirect(url);
  }

  return NextResponse.next();
}

export const config = {
  // Match app pages only — /api routes do their own session checks.
  matcher: [
    "/map/:path*",
    "/reserve/:path*",
    "/my-reservations/:path*",
    "/profile/:path*",
    "/admin/:path*",
    "/login",
    "/register",
  ],
};
