import { describe, expect, it } from "vitest";

import { decorateFluxPrompt } from "../../src/lib/ai/images/prompt";

describe("FLUX image prompt decorator", () => {
  it("wraps the card prompt in the exact required template", () => {
    expect(decorateFluxPrompt("a neural network learning loop")).toBe(
      "flat vector illustration of a neural network learning loop, isolated on dark background, minimalist modern tech design, perfect composition, 4k resolution"
    );
  });
});
