import { NextResponse } from "next/server";
import type { NextRequest } from "next/server";

const AUTH_COOKIE_NAME = "gs_session";

function getRoleFromCookie(request: NextRequest) {
  const token = request.cookies.get(AUTH_COOKIE_NAME)?.value;

  if (!token) {
    return null;
  }

  try {
    const payloadPart = token.split(".")[1];

    if (!payloadPart) {
      return null;
    }

    const json = atob(payloadPart.replace(/-/g, "+").replace(/_/g, "/"));
    const decoded = JSON.parse(json) as { role?: string };

    if (decoded.role === "ADMIN" || decoded.role === "USER") {
      return decoded.role;
    }

    return null;
  } catch {
    return null;
  }
}

export function proxy(request: NextRequest) {
  const { pathname } = request.nextUrl;
  const role = getRoleFromCookie(request);
  const isAdminPath = pathname.startsWith("/admin");
  const isAuthPath = pathname === "/login" || pathname === "/register";

  if (isAdminPath && role !== "ADMIN") {
    const loginUrl = new URL("/login", request.url);
    return NextResponse.redirect(loginUrl);
  }

  if (role === "ADMIN" && !isAdminPath && !isAuthPath && !pathname.startsWith("/api")) {
    return NextResponse.redirect(new URL("/admin", request.url));
  }

  return NextResponse.next();
}

export const config = {
  matcher: [
    "/admin/:path*",
    "/((?!api|_next/static|_next/image|favicon.ico|images/|uploads/).*)",
  ],
};
