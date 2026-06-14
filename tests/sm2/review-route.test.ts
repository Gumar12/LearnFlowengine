import { beforeEach, describe, expect, it, vi } from "vitest";

const baseCard = {
  id: "card-1",
  deckId: "deck-1",
  title: "Card",
  type: "FLASHCARD",
  content: { question: "Q", answer: "A" },
  imageUrl: null,
  imagePrompt: null,
  imageStatus: "PENDING",
  imageError: null,
  repetitions: 1,
  interval: 1,
  easeFactor: 2.5,
  nextReviewDate: new Date("2026-01-01T00:00:00.000Z"),
  createdAt: new Date("2026-01-01T00:00:00.000Z")
};

function reviewRequest(body: string) {
  return new Request("http://localhost/api/cards/card-1/review", {
    method: "POST",
    body,
    headers: {
      "content-type": "application/json"
    }
  });
}

function oversizedReviewRequest() {
  return new Request("http://localhost/api/cards/card-1/review", {
    method: "POST",
    body: JSON.stringify({ quality: 5, padding: "x".repeat(70 * 1024) }),
    headers: {
      "content-type": "application/json"
    }
  });
}

async function importReviewRoute(options: {
  requireCurrentUser?: ReturnType<typeof vi.fn>;
  getCardForUser?: ReturnType<typeof vi.fn>;
  updateCardReview?: ReturnType<typeof vi.fn>;
} = {}) {
  const requireCurrentUser =
    options.requireCurrentUser ??
    vi.fn().mockResolvedValue({ id: "user-1", email: "a@example.com" });
  const getCardForUser =
    options.getCardForUser ?? vi.fn().mockResolvedValue(baseCard);
  const updateCardReview =
    options.updateCardReview ??
    vi.fn().mockImplementation((_cardId, _userId, review) =>
      Promise.resolve({ ...baseCard, ...review })
    );

  vi.doMock("server-only", () => ({}));
  vi.doMock("../../src/lib/auth", () => ({ requireCurrentUser }));
  vi.doMock("../../src/lib/db/cards", () => ({ getCardForUser }));
  vi.doMock("../../src/lib/db/decks", () => ({ updateCardReview }));

  const route = await import("../../src/app/api/cards/[id]/review/route");

  return { ...route, requireCurrentUser, getCardForUser, updateCardReview };
}

describe("cards review route", () => {
  beforeEach(() => {
    vi.useRealTimers();
    vi.resetModules();
    vi.clearAllMocks();
  });

  it("returns INVALID_JSON for malformed JSON", async () => {
    const { POST } = await importReviewRoute();

    const response = await POST(reviewRequest("{"), {
      params: Promise.resolve({ id: "card-1" })
    });

    expect(response.status).toBe(400);
    await expect(response.json()).resolves.toEqual({
      error: {
        code: "INVALID_JSON",
        message: "Request body must be valid JSON."
      }
    });
  });

  it("returns REQUEST_TOO_LARGE for oversized bodies counted from the stream", async () => {
    const { POST, getCardForUser, updateCardReview } = await importReviewRoute();

    const response = await POST(oversizedReviewRequest(), {
      params: Promise.resolve({ id: "card-1" })
    });

    expect(response.status).toBe(413);
    await expect(response.json()).resolves.toEqual({
      error: {
        code: "REQUEST_TOO_LARGE",
        message: "Request body is too large."
      }
    });
    expect(getCardForUser).not.toHaveBeenCalled();
    expect(updateCardReview).not.toHaveBeenCalled();
  });

  it.each([
    {},
    { quality: -1 },
    { quality: 6 },
    { quality: 2.5 },
    { quality: "5" }
  ])("returns INVALID_QUALITY for %j", async (body) => {
    const { POST } = await importReviewRoute();

    const response = await POST(reviewRequest(JSON.stringify(body)), {
      params: Promise.resolve({ id: "card-1" })
    });

    expect(response.status).toBe(400);
    await expect(response.json()).resolves.toEqual({
      error: {
        code: "INVALID_QUALITY",
        message: "quality must be an integer between 0 and 5."
      }
    });
  });

  it("returns UNAUTHORIZED when the user is not authenticated", async () => {
    const { POST } = await importReviewRoute({
      requireCurrentUser: vi.fn().mockRejectedValue({ code: "UNAUTHORIZED", status: 401 })
    });

    const response = await POST(reviewRequest(JSON.stringify({ quality: 5 })), {
      params: Promise.resolve({ id: "card-1" })
    });

    expect(response.status).toBe(401);
    await expect(response.json()).resolves.toEqual({
      error: {
        code: "UNAUTHORIZED",
        message: "Authentication required."
      }
    });
  });

  it("returns NOT_FOUND when the card is missing or not owned by the user", async () => {
    const { POST, getCardForUser, updateCardReview } = await importReviewRoute({
      getCardForUser: vi.fn().mockResolvedValue(null)
    });

    const response = await POST(reviewRequest(JSON.stringify({ quality: 5 })), {
      params: Promise.resolve({ id: "card-1" })
    });

    expect(response.status).toBe(404);
    await expect(response.json()).resolves.toEqual({
      error: {
        code: "NOT_FOUND",
        message: "Card not found."
      }
    });
    expect(getCardForUser).toHaveBeenCalledWith("card-1", "user-1");
    expect(updateCardReview).not.toHaveBeenCalled();
  });

  it("calculates SM-2 from current card state, persists through scoped helper, and returns the updated card", async () => {
    vi.useFakeTimers();
    vi.setSystemTime(new Date("2026-05-26T00:00:00.000Z"));

    const updatedCard = {
      ...baseCard,
      repetitions: 2,
      interval: 6,
      easeFactor: 2.6,
      nextReviewDate: new Date("2026-06-01T00:00:00.000Z")
    };
    const updateCardReview = vi.fn().mockResolvedValue(updatedCard);
    const { POST, getCardForUser } = await importReviewRoute({ updateCardReview });

    const response = await POST(
      reviewRequest(
        JSON.stringify({
          quality: 5,
          repetitions: 999,
          interval: 999,
          easeFactor: 9,
          nextReviewDate: "2099-01-01T00:00:00.000Z"
        })
      ),
      {
        params: Promise.resolve({ id: "card-1" })
      }
    );

    expect(response.status).toBe(200);
    await expect(response.json()).resolves.toEqual({
      card: {
        ...updatedCard,
        nextReviewDate: "2026-06-01T00:00:00.000Z",
        createdAt: "2026-01-01T00:00:00.000Z"
      }
    });
    expect(getCardForUser).toHaveBeenCalledWith("card-1", "user-1");
    expect(updateCardReview).toHaveBeenCalledWith("card-1", "user-1", {
      repetitions: 2,
      interval: 6,
      easeFactor: 2.6,
      nextReviewDate: new Date("2026-06-01T00:00:00.000Z")
    });
  });

  it("returns NOT_FOUND when the scoped update finds no card", async () => {
    const { POST } = await importReviewRoute({
      updateCardReview: vi.fn().mockResolvedValue(null)
    });

    const response = await POST(reviewRequest(JSON.stringify({ quality: 5 })), {
      params: Promise.resolve({ id: "card-1" })
    });

    expect(response.status).toBe(404);
    await expect(response.json()).resolves.toMatchObject({
      error: {
        code: "NOT_FOUND"
      }
    });
  });

  it("accepts async params", async () => {
    const params = new Promise<{ id: string }>((resolve) => {
      setTimeout(() => resolve({ id: "card-1" }), 0);
    });
    const { POST, getCardForUser } = await importReviewRoute();

    const response = await POST(reviewRequest(JSON.stringify({ quality: 3 })), {
      params
    });

    expect(response.status).toBe(200);
    expect(getCardForUser).toHaveBeenCalledWith("card-1", "user-1");
  });
});
