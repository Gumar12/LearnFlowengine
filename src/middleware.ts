import { NextResponse, type NextRequest } from "next/server";

const sessionCookieName = "learnflow_session";
const protectedPathPrefixes = ["/decks", "/review"];

function hasSessionCookie(request: NextRequest): boolean {
  return request.cookies.has(sessionCookieName);
}

export function middleware(request: NextRequest) {
  const isProtectedPath = protectedPathPrefixes.some((prefix) =>
    request.nextUrl.pathname.startsWith(prefix)
  );

  // This middleware is a UX redirect only. Server helpers verify signed tokens
  // and remain the authorization boundary for protected data/actions.
  if (!isProtectedPath || hasSessionCookie(request)) {
    return NextResponse.next();
  }

  const loginUrl = new URL("/login", request.url);
  loginUrl.searchParams.set("next", request.nextUrl.pathname);

  return NextResponse.redirect(loginUrl);
}

export const config = {
  matcher: ["/decks/:path*", "/review/:path*"]
};
