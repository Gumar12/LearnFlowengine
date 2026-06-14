import { beforeEach, describe, expect, it, vi } from "vitest";

const createdAt = new Date("2026-05-26T00:00:00.000Z");
const nextReviewDate = new Date("2026-05-26T01:00:00.000Z");

const validCard = {
  id: "card-1",
  deckId: "deck-1",
  title: "Card",
  type: "FLASHCARD",
  content: { question: "Q", answer: "A" },
  imageUrl: null,
  imagePrompt: null,
  imageStatus: "PENDING",
  imageError: null,
  repetitions: 0,
  interval: 0,
  easeFactor: 2.5,
  nextReviewDate,
  createdAt
};

function mockPrisma(prisma: unknown) {
  vi.doMock("server-only", () => ({}));
  vi.doMock("../../src/lib/db/prisma", () => ({ prisma }));
}

describe("deck DB helpers", () => {
  beforeEach(() => {
    vi.resetModules();
    vi.clearAllMocks();
  });

  it("lists decks for a user with a direct userId predicate and minimal dashboard fields", async () => {
    const findMany = vi.fn().mockResolvedValue([
      {
        id: "deck-1",
        title: "Deck",
        description: "Description",
        userId: "user-1",
        createdAt,
        _count: { cards: 3 }
      }
    ]);
    mockPrisma({ deck: { findMany } });

    const { listDecksForUser } = await import("../../src/lib/db/decks");

    await expect(listDecksForUser("user-1")).resolves.toEqual([
      {
        id: "deck-1",
        title: "Deck",
        description: "Description",
        createdAt,
        cardCount: 3
      }
    ]);
    expect(findMany).toHaveBeenCalledWith({
      where: {
        userId: "user-1"
      },
      select: {
        id: true,
        title: true,
        description: true,
        userId: true,
        createdAt: true,
        _count: {
          select: {
            cards: true
          }
        }
      },
      orderBy: {
        createdAt: "desc"
      }
    });
  });

  it("gets one deck through a direct deckId and userId predicate", async () => {
    const findFirst = vi.fn().mockResolvedValue({
      id: "deck-1",
      title: "Deck",
      description: "Description",
      userId: "user-1",
      createdAt,
      cards: [validCard]
    });
    mockPrisma({ deck: { findFirst } });

    const { getDeckForUser } = await import("../../src/lib/db/decks");

    await expect(getDeckForUser("deck-1", "user-1")).resolves.toMatchObject({
      id: "deck-1",
      userId: "user-1",
      cards: [{ id: "card-1" }]
    });
    expect(findFirst).toHaveBeenCalledWith({
      where: {
        id: "deck-1",
        userId: "user-1"
      },
      include: {
        cards: {
          orderBy: {
            createdAt: "asc"
          }
        }
      }
    });
  });

  it("returns null when the scoped deck lookup finds no deck", async () => {
    const findFirst = vi.fn().mockResolvedValue(null);
    mockPrisma({ deck: { findFirst } });

    const { getDeckForUser } = await import("../../src/lib/db/decks");

    await expect(getDeckForUser("deck-1", "user-1")).resolves.toBeNull();
    expect(findFirst).toHaveBeenCalledWith(
      expect.objectContaining({
        where: {
          id: "deck-1",
          userId: "user-1"
        }
      })
    );
  });
});
