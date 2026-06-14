import { beforeEach, describe, expect, it, vi } from "vitest";

import { AuthError } from "../../src/lib/auth/errors";

const redirectError = new Error("NEXT_REDIRECT");

async function importPageAuth(requireCurrentUser: ReturnType<typeof vi.fn>) {
  const redirect = vi.fn((path: string) => {
    throw Object.assign(redirectError, { path });
  });

  vi.doMock("server-only", () => ({}));
  vi.doMock("next/navigation", () => ({ redirect }));
  vi.doMock("../../src/lib/auth/session", () => ({ requireCurrentUser }));

  const pageAuth = await import("../../src/lib/auth/page");

  return { ...pageAuth, redirect };
}

describe("server page auth", () => {
  beforeEach(() => {
    vi.resetModules();
    vi.clearAllMocks();
  });

  it("redirects typed unauthorized errors to login with a safe next path", async () => {
    const requireCurrentUser = vi.fn().mockRejectedValue(new AuthError());
    const { requireCurrentUserForPage, redirect } = await importPageAuth(requireCurrentUser);

    await expect(requireCurrentUserForPage("/decks/deck-1")).rejects.toBe(redirectError);

    expect(redirect).toHaveBeenCalledWith("/login?next=%2Fdecks%2Fdeck-1");
  });

  it("does not convert unexpected auth failures into redirects", async () => {
    const failure = new Error("database unavailable");
    const requireCurrentUser = vi.fn().mockRejectedValue(failure);
    const { requireCurrentUserForPage, redirect } = await importPageAuth(requireCurrentUser);

    await expect(requireCurrentUserForPage("/review")).rejects.toBe(failure);

    expect(redirect).not.toHaveBeenCalled();
  });
});
