import "server-only";

import { cookies } from "next/headers";

import {
  createSessionToken,
  requireCurrentUserFromToken,
  sessionMaxAgeSeconds,
  verifySessionToken,
  type PublicUser
} from "./session-core";

export const sessionCookieName = "learnflow_session";

export async function getCurrentUser(): Promise<PublicUser | null> {
  const cookieStore = await cookies();
  return verifySessionToken(cookieStore.get(sessionCookieName)?.value);
}

export async function requireCurrentUser(): Promise<PublicUser> {
  const cookieStore = await cookies();
  return requireCurrentUserFromToken(cookieStore.get(sessionCookieName)?.value);
}

export async function setSessionCookie(user: PublicUser): Promise<void> {
  const cookieStore = await cookies();

  cookieStore.set(sessionCookieName, await createSessionToken(user), {
    httpOnly: true,
    sameSite: "lax",
    secure: process.env.NODE_ENV === "production",
    path: "/",
    maxAge: sessionMaxAgeSeconds,
    expires: new Date(Date.now() + sessionMaxAgeSeconds * 1000)
  });
}

export async function clearSessionCookie(): Promise<void> {
  const cookieStore = await cookies();
  cookieStore.delete(sessionCookieName);
}
