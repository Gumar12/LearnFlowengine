import { beforeEach, describe, expect, it, vi } from "vitest";

const redirectError = new Error("NEXT_REDIRECT");

function formData(fields: Record<string, string>) {
  const data = new FormData();

  for (const [key, value] of Object.entries(fields)) {
    data.set(key, value);
  }

  return data;
}

async function importActions({
  prisma,
  hashPassword = vi.fn(),
  verifyPassword = vi.fn(),
  setSessionCookie = vi.fn()
}: {
  prisma: unknown;
  hashPassword?: ReturnType<typeof vi.fn>;
  verifyPassword?: ReturnType<typeof vi.fn>;
  setSessionCookie?: ReturnType<typeof vi.fn>;
}) {
  const redirect = vi.fn((path: string) => {
    throw Object.assign(redirectError, { path });
  });

  vi.doMock("server-only", () => ({}));
  vi.doMock("next/navigation", () => ({ redirect }));
  vi.doMock("../../src/lib/db/prisma", () => ({ prisma }));
  vi.doMock("../../src/lib/auth/password", () => ({ hashPassword, verifyPassword }));
  vi.doMock("../../src/lib/auth/session", () => ({ setSessionCookie }));

  const actions = await import("../../src/app/(auth)/actions");

  return {
    ...actions,
    redirect,
    hashPassword,
    verifyPassword,
    setSessionCookie
  };
}

describe("auth server actions", () => {
  beforeEach(() => {
    vi.resetModules();
    vi.clearAllMocks();
  });

  it("registers a normalized email with a hashed password and sets a session", async () => {
    const create = vi.fn().mockResolvedValue({
      id: "user_123",
      email: "person@example.com",
      password: "hashed-password"
    });
    const hashPassword = vi.fn().mockResolvedValue("hashed-password");
    const setSessionCookie = vi.fn().mockResolvedValue(undefined);
    const { registerAction, redirect } = await importActions({
      prisma: { user: { create } },
      hashPassword,
      setSessionCookie
    });

    await expect(
      registerAction(formData({ email: " Person@Example.COM ", password: "correct horse" }))
    ).rejects.toBe(redirectError);

    expect(hashPassword).toHaveBeenCalledWith("correct horse");
    expect(create).toHaveBeenCalledWith({
      data: {
        email: "person@example.com",
        password: "hashed-password"
      },
      select: {
        id: true,
        email: true
      }
    });
    expect(setSessionCookie).toHaveBeenCalledWith({
      id: "user_123",
      email: "person@example.com"
    });
    expect(redirect).toHaveBeenCalledWith("/");
  });

  it("handles duplicate registration as a generic auth failure without setting a session", async () => {
    const duplicateEmailError = { code: "P2002", meta: { target: ["email"] } };
    const create = vi.fn().mockRejectedValue(duplicateEmailError);
    const hashPassword = vi.fn().mockResolvedValue("hashed-password");
    const setSessionCookie = vi.fn();
    const { registerAction, redirect } = await importActions({
      prisma: { user: { create } },
      hashPassword,
      setSessionCookie
    });

    await expect(
      registerAction(formData({ email: "person@example.com", password: "correct horse" }))
    ).rejects.toBe(redirectError);

    expect(setSessionCookie).not.toHaveBeenCalled();
    expect(redirect).toHaveBeenCalledWith("/register?error=invalid_credentials");
  });

  it("logs in with a verified password and sets a session", async () => {
    const findUnique = vi.fn().mockResolvedValue({
      id: "user_123",
      email: "person@example.com",
      password: "hashed-password"
    });
    const verifyPassword = vi.fn().mockResolvedValue(true);
    const setSessionCookie = vi.fn().mockResolvedValue(undefined);
    const { loginAction, redirect } = await importActions({
      prisma: { user: { findUnique } },
      verifyPassword,
      setSessionCookie
    });

    await expect(
      loginAction(formData({ email: " Person@Example.COM ", password: "correct horse" }))
    ).rejects.toBe(redirectError);

    expect(findUnique).toHaveBeenCalledWith({
      where: {
        email: "person@example.com"
      },
      select: {
        id: true,
        email: true,
        password: true
      }
    });
    expect(verifyPassword).toHaveBeenCalledWith("correct horse", "hashed-password");
    expect(setSessionCookie).toHaveBeenCalledWith({
      id: "user_123",
      email: "person@example.com"
    });
    expect(redirect).toHaveBeenCalledWith("/");
  });

  it("rejects wrong passwords and missing users generically without setting a session", async () => {
    const setSessionCookie = vi.fn();
    const findUnique = vi.fn().mockResolvedValueOnce(null).mockResolvedValueOnce({
      id: "user_123",
      email: "person@example.com",
      password: "hashed-password"
    });
    const verifyPassword = vi.fn().mockResolvedValue(false);
    const { loginAction, redirect } = await importActions({
      prisma: { user: { findUnique } },
      verifyPassword,
      setSessionCookie
    });

    await expect(
      loginAction(formData({ email: "missing@example.com", password: "wrong password" }))
    ).rejects.toBe(redirectError);
    await expect(
      loginAction(formData({ email: "person@example.com", password: "wrong password" }))
    ).rejects.toBe(redirectError);

    expect(setSessionCookie).not.toHaveBeenCalled();
    expect(redirect).toHaveBeenNthCalledWith(1, "/login?error=invalid_credentials");
    expect(redirect).toHaveBeenNthCalledWith(2, "/login?error=invalid_credentials");
  });
});
