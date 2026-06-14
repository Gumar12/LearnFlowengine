import { beforeEach, describe, expect, it, vi } from "vitest";

const card = {
  id: "card-1",
  deckId: "deck-1",
  title: "Card",
  type: "FLASHCARD",
  content: { question: "Q", answer: "A" },
  imageUrl: null,
  imagePrompt: "vector learning map",
  imageStatus: "PENDING",
  imageError: null,
  repetitions: 0,
  interval: 0,
  easeFactor: 2.5,
  nextReviewDate: new Date("2026-01-01T00:00:00.000Z"),
  createdAt: new Date("2026-01-01T00:00:00.000Z")
};

function request(url: string) {
  return new Request(url, { method: "POST" });
}

async function bodyOf(response: Response) {
  return response.json() as Promise<{ error?: { code: string }; queued?: number }>;
}

describe("image trigger routes", () => {
  beforeEach(() => {
    vi.resetModules();
    vi.clearAllMocks();
  });

  it("deck image route verifies ownership, queues eligible cards, and returns 202", async () => {
    const requireCurrentUser = vi.fn().mockResolvedValue({ id: "user-1", email: "a@example.com" });
    const getDeckForUser = vi.fn().mockResolvedValue({
      id: "deck-1",
      userId: "user-1",
      title: "Deck",
      description: "Deck",
      createdAt: new Date("2026-01-01T00:00:00.000Z"),
      cards: [
        card,
        { ...card, id: "card-2", imageStatus: "FAILED" },
        { ...card, id: "card-3", imagePrompt: null },
        { ...card, id: "card-4", imageStatus: "READY", imageUrl: "https://cdn.example/card-4.png" }
      ]
    });
    const enqueueImageJobs = vi.fn().mockResolvedValue({ queued: 2, mode: "local" });

    vi.doMock("server-only", () => ({}));
    vi.doMock("../../src/lib/auth", () => ({ requireCurrentUser }));
    vi.doMock("../../src/lib/db/decks", () => ({ getDeckForUser }));
    vi.doMock("../../src/lib/ai/images/queue", () => ({ enqueueImageJobs }));

    const { POST } = await import("../../src/app/api/decks/[id]/images/route");
    const response = await POST(request("http://localhost/api/decks/deck-1/images"), {
      params: Promise.resolve({ id: "deck-1" })
    });

    expect(response.status).toBe(202);
    await expect(bodyOf(response)).resolves.toMatchObject({ queued: 2 });
    expect(getDeckForUser).toHaveBeenCalledWith("deck-1", "user-1");
    expect(enqueueImageJobs).toHaveBeenCalledWith(["card-1", "card-2"], "user-1");
  });

  it("deck image route returns 404 when the deck is not owned by the user", async () => {
    vi.doMock("server-only", () => ({}));
    vi.doMock("../../src/lib/auth", () => ({
      requireCurrentUser: vi.fn().mockResolvedValue({ id: "user-1", email: "a@example.com" })
    }));
    vi.doMock("../../src/lib/db/decks", () => ({ getDeckForUser: vi.fn().mockResolvedValue(null) }));
    vi.doMock("../../src/lib/ai/images/queue", () => ({ enqueueImageJobs: vi.fn() }));

    const { POST } = await import("../../src/app/api/decks/[id]/images/route");
    const response = await POST(request("http://localhost/api/decks/deck-1/images"), {
      params: Promise.resolve({ id: "deck-1" })
    });

    expect(response.status).toBe(404);
    await expect(bodyOf(response)).resolves.toMatchObject({ error: { code: "NOT_FOUND" } });
  });

  it("card image route verifies ownership, queues one card, and returns 202", async () => {
    const requireCurrentUser = vi.fn().mockResolvedValue({ id: "user-1", email: "a@example.com" });
    const getCardForUser = vi.fn().mockResolvedValue(card);
    const enqueueImageJobs = vi.fn().mockResolvedValue({ queued: 1, mode: "local" });

    vi.doMock("server-only", () => ({}));
    vi.doMock("../../src/lib/auth", () => ({ requireCurrentUser }));
    vi.doMock("../../src/lib/db/cards", () => ({ getCardForUser }));
    vi.doMock("../../src/lib/ai/images/queue", () => ({ enqueueImageJobs }));

    const { POST } = await import("../../src/app/api/cards/[id]/image/route");
    const response = await POST(request("http://localhost/api/cards/card-1/image"), {
      params: Promise.resolve({ id: "card-1" })
    });

    expect(response.status).toBe(202);
    await expect(bodyOf(response)).resolves.toMatchObject({ queued: 1 });
    expect(getCardForUser).toHaveBeenCalledWith("card-1", "user-1");
    expect(enqueueImageJobs).toHaveBeenCalledWith(["card-1"], "user-1");
  });

  it("card image route rejects cards without an image prompt", async () => {
    vi.doMock("server-only", () => ({}));
    vi.doMock("../../src/lib/auth", () => ({
      requireCurrentUser: vi.fn().mockResolvedValue({ id: "user-1", email: "a@example.com" })
    }));
    vi.doMock("../../src/lib/db/cards", () => ({
      getCardForUser: vi.fn().mockResolvedValue({ ...card, imagePrompt: null })
    }));
    vi.doMock("../../src/lib/ai/images/queue", () => ({ enqueueImageJobs: vi.fn() }));

    const { POST } = await import("../../src/app/api/cards/[id]/image/route");
    const response = await POST(request("http://localhost/api/cards/card-1/image"), {
      params: Promise.resolve({ id: "card-1" })
    });

    expect(response.status).toBe(400);
    await expect(bodyOf(response)).resolves.toMatchObject({ error: { code: "IMAGE_PROMPT_REQUIRED" } });
  });
});
