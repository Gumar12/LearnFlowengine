import "server-only";

import { createHmac, timingSafeEqual } from "node:crypto";

import { AuthError } from "./errors";

export type PublicUser = {
  id: string;
  email: string;
};

const sessionTokenVersion = "v1";
const minimumProductionSecretBytes = 32;

export const sessionMaxAgeSeconds = 60 * 60 * 24 * 7;

function base64UrlEncode(value: string): string {
  return Buffer.from(value, "utf8").toString("base64url");
}

function base64UrlDecode(value: string): string {
  return Buffer.from(value, "base64url").toString("utf8");
}

function getSessionSecret(): string {
  const secret = process.env.NEXTAUTH_SECRET?.trim();

  if (!secret && process.env.NODE_ENV === "production") {
    throw new Error("NEXTAUTH_SECRET is required in production.");
  }

  if (
    process.env.NODE_ENV === "production" &&
    secret &&
    Buffer.byteLength(secret, "utf8") < minimumProductionSecretBytes
  ) {
    throw new Error("NEXTAUTH_SECRET must be at least 32 characters long in production.");
  }

  return secret || "learnflow-local-development-secret";
}

function signPayload(payload: string): string {
  return createHmac("sha256", getSessionSecret()).update(payload).digest("base64url");
}

function signaturesMatch(actual: string, expected: string): boolean {
  const actualBytes = Buffer.from(actual);
  const expectedBytes = Buffer.from(expected);

  return actualBytes.length === expectedBytes.length && timingSafeEqual(actualBytes, expectedBytes);
}

export async function createSessionToken(user: PublicUser & Record<string, unknown>): Promise<string> {
  const issuedAt = Math.floor(Date.now() / 1000);
  const payload = base64UrlEncode(
    JSON.stringify({
      version: sessionTokenVersion,
      iat: issuedAt,
      exp: issuedAt + sessionMaxAgeSeconds,
      user: {
        id: user.id,
        email: user.email
      }
    })
  );

  return `${payload}.${signPayload(payload)}`;
}

export async function verifySessionToken(token: string | null | undefined): Promise<PublicUser | null> {
  if (!token) {
    return null;
  }

  const [payload, signature, extra] = token.split(".");

  if (!payload || !signature || extra || !signaturesMatch(signature, signPayload(payload))) {
    return null;
  }

  try {
    const parsed = JSON.parse(base64UrlDecode(payload)) as {
      version?: unknown;
      iat?: unknown;
      exp?: unknown;
      user?: { id?: unknown; email?: unknown };
    };

    if (
      parsed.version !== sessionTokenVersion ||
      typeof parsed.iat !== "number" ||
      typeof parsed.exp !== "number" ||
      !Number.isInteger(parsed.iat) ||
      !Number.isInteger(parsed.exp) ||
      parsed.exp <= parsed.iat ||
      parsed.exp <= Math.floor(Date.now() / 1000) ||
      typeof parsed.user?.id !== "string" ||
      typeof parsed.user.email !== "string"
    ) {
      return null;
    }

    return {
      id: parsed.user.id,
      email: parsed.user.email
    };
  } catch {
    return null;
  }
}

export async function requireCurrentUserFromToken(
  token: string | null | undefined
): Promise<PublicUser> {
  const user = await verifySessionToken(token);

  if (!user) {
    throw new AuthError();
  }

  return user;
}
