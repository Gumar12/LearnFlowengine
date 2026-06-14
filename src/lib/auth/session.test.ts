import { afterEach, describe, expect, it, vi } from "vitest";

vi.mock("server-only", () => ({}));
vi.mock("next/headers", () => ({
  cookies: vi.fn()
}));

import { cookies } from "next/headers";
import { AuthError } from "./errors";
import {
  createSessionToken,
  requireCurrentUserFromToken,
  verifySessionToken
} from "./session-core";
import { sessionCookieName, setSessionCookie } from "./session";

const oneWeekInSeconds = 60 * 60 * 24 * 7;

function decodeTokenPayload(token: string) {
  return JSON.parse(Buffer.from(token.split(".")[0] ?? "", "base64url").toString("utf8")) as Record<
    string,
    unknown
  >;
}

describe("session token helpers", () => {
  const originalEnv = process.env;

  afterEach(() => {
    process.env = originalEnv;
    vi.unstubAllEnvs();
    vi.useRealTimers();
    vi.mocked(cookies).mockReset();
  });

  it("round-trips only the public user identity", async () => {
    vi.stubEnv("NEXTAUTH_SECRET", "unit-test-secret");

    const token = await createSessionToken({
      id: "user_123",
      email: "person@example.com",
      password: "plaintext"
    });

    expect(token).not.toContain("plaintext");
    await expect(verifySessionToken(token)).resolves.toEqual({
      id: "user_123",
      email: "person@example.com"
    });

    expect(decodeTokenPayload(token)).toEqual({
      version: "v1",
      iat: expect.any(Number),
      exp: expect.any(Number),
      user: {
        id: "user_123",
        email: "person@example.com"
      }
    });
  });

  it("rejects expired session tokens", async () => {
    vi.stubEnv("NEXTAUTH_SECRET", "unit-test-secret");
    vi.useFakeTimers();
    vi.setSystemTime(new Date("2026-01-01T00:00:00.000Z"));

    const token = await createSessionToken({ id: "user_123", email: "person@example.com" });

    vi.setSystemTime(new Date("2026-01-08T00:00:01.000Z"));

    await expect(verifySessionToken(token)).resolves.toBeNull();
  });

  it("rejects tampered session tokens", async () => {
    vi.stubEnv("NEXTAUTH_SECRET", "unit-test-secret");
    const token = await createSessionToken({ id: "user_123", email: "person@example.com" });

    await expect(verifySessionToken(`${token}tampered`)).resolves.toBeNull();
  });

  it("throws a typed auth error when a required user is missing", async () => {
    await expect(requireCurrentUserFromToken(null)).rejects.toMatchObject({
      code: "UNAUTHORIZED",
      status: 401
    });
    await expect(requireCurrentUserFromToken(null)).rejects.toBeInstanceOf(AuthError);
  });

  it("requires an explicit session secret in production", async () => {
    vi.stubEnv("NODE_ENV", "production");
    vi.stubEnv("NEXTAUTH_SECRET", "");

    await expect(
      createSessionToken({ id: "user_123", email: "person@example.com" })
    ).rejects.toThrow("NEXTAUTH_SECRET");
  });

  it("rejects weak session secrets in production", async () => {
    vi.stubEnv("NODE_ENV", "production");
    vi.stubEnv("NEXTAUTH_SECRET", "short-secret");

    await expect(
      createSessionToken({ id: "user_123", email: "person@example.com" })
    ).rejects.toThrow("NEXTAUTH_SECRET must be at least 32 characters");
  });

  it("sets hardened cookie options with an explicit lifetime", async () => {
    vi.stubEnv("NEXTAUTH_SECRET", "unit-test-secret-with-at-least-32-characters");
    vi.stubEnv("NODE_ENV", "production");
    vi.useFakeTimers();
    vi.setSystemTime(new Date("2026-01-01T00:00:00.000Z"));
    const setCookie = vi.fn();
    vi.mocked(cookies).mockResolvedValue({
      set: setCookie
    } as never);

    await setSessionCookie({ id: "user_123", email: "person@example.com" });

    expect(setCookie).toHaveBeenCalledWith(
      sessionCookieName,
      expect.any(String),
      expect.objectContaining({
        httpOnly: true,
        sameSite: "lax",
        secure: true,
        path: "/",
        maxAge: oneWeekInSeconds,
        expires: new Date("2026-01-08T00:00:00.000Z")
      })
    );
  });
});
