import React from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it, vi } from "vitest";

vi.mock("server-only", () => ({}));

describe("register page", () => {
  it("shows the generic auth failure message for registration errors", async () => {
    (globalThis as unknown as { React: typeof React }).React = React;
    const { default: RegisterPage } = await import("../../src/app/(auth)/register/page");

    const html = renderToStaticMarkup(
      await RegisterPage({
        searchParams: Promise.resolve({
          error: "invalid_credentials"
        })
      })
    );

    expect(html).toContain("Invalid email or password.");
    expect(html).not.toContain("Registration is not connected yet.");
  });
});
