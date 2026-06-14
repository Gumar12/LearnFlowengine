import React from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";

import { ProtectedAppShell } from "../../src/components/layout/ProtectedAppShell";

describe("protected app shell", () => {
  it("renders the remix-style cockpit header with real route navigation", () => {
    const html = renderToStaticMarkup(
      <ProtectedAppShell active="create" userEmail="learner@example.com">
        <div>Protected content</div>
      </ProtectedAppShell>
    );

    expect(html).toContain("lf-header");
    expect(html).toContain("h-[72px]");
    expect(html).toContain("LearnFlow");
    expect(html).toContain("Engine");
    expect(html).toContain('href="/"');
    expect(html).toContain('href="/decks/new"');
    expect(html).toContain('href="/review"');
    expect(html).toContain('href="/playground/cards"');
    expect(html).toContain("learner@example.com");
    expect(html).toContain('data-active="true"');
    expect(html).toContain("Protected content");
  });
});
