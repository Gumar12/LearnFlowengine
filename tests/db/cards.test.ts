import { beforeEach, describe, expect, it, vi } from "vitest";

const createdAt = new Date("2026-05-26T00:00:00.000Z");
const now = new Date("2026-05-26T12:00:00.000Z");

const dueCard = {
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
  nextReviewDate: new Date("2026-05-26T10:00:00.000Z"),
  createdAt,
  deck: {
    id: "deck-1",
    title: "Deck",
    description: "Description",
    userId: "user-1",
    createdAt
  }
};

function mockPrisma(prisma: unknown) {
  vi.doMock("server-only", () => ({}));
  vi.doMock("../../src/lib/db/prisma", () => ({ prisma }));
}

describe("card DB helpers", () => {
  beforeEach(() => {
    vi.resetModules();
    vi.clearAllMocks();
  });

  it("lists due review cards scoped through the owning deck and ordered by next review date", async () => {
    const findMany = vi.fn().mockResolvedValue([dueCard]);
    mockPrisma({ card: { findMany } });

    const { listDueReviewCardsForUser } = await import("../../src/lib/db/cards");

    await expect(listDueReviewCardsForUser("user-1", now)).resolves.toEqual([
      {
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
        nextReviewDate: new Date("2026-05-26T10:00:00.000Z"),
        createdAt,
        deck: {
          id: "deck-1",
          title: "Deck",
          description: "Description",
          createdAt
        }
      }
    ]);
    expect(findMany).toHaveBeenCalledWith({
      where: {
        nextReviewDate: {
          lte: now
        },
        deck: {
          userId: "user-1"
        }
      },
      include: {
        deck: true
      },
      orderBy: {
        nextReviewDate: "asc"
      }
    });
  });

  it("returns an empty due review list when the scoped query finds no cards", async () => {
    const findMany = vi.fn().mockResolvedValue([]);
    mockPrisma({ card: { findMany } });

    const { listDueReviewCardsForUser } = await import("../../src/lib/db/cards");

    await expect(listDueReviewCardsForUser("user-1", now)).resolves.toEqual([]);
    expect(findMany).toHaveBeenCalledWith(
      expect.objectContaining({
        where: expect.objectContaining({
          deck: {
            userId: "user-1"
          }
        })
      })
    );
  });

  it("gets a card through the owning deck scope", async () => {
    const cardRecord = {
      id: dueCard.id,
      deckId: dueCard.deckId,
      title: dueCard.title,
      type: dueCard.type,
      content: dueCard.content,
      imageUrl: dueCard.imageUrl,
      imagePrompt: dueCard.imagePrompt,
      imageStatus: dueCard.imageStatus,
      imageError: dueCard.imageError,
      repetitions: dueCard.repetitions,
      interval: dueCard.interval,
      easeFactor: dueCard.easeFactor,
      nextReviewDate: dueCard.nextReviewDate,
      createdAt: dueCard.createdAt
    };
    const findFirst = vi.fn().mockResolvedValue(cardRecord);
    mockPrisma({ card: { findFirst } });

    const { getCardForUser } = await import("../../src/lib/db/cards");

    await expect(getCardForUser("card-1", "user-1")).resolves.toEqual({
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
      nextReviewDate: new Date("2026-05-26T10:00:00.000Z"),
      createdAt
    });
    expect(findFirst).toHaveBeenCalledWith({
      where: {
        id: "card-1",
        deck: {
          userId: "user-1"
        }
      }
    });
  });

  it("returns null when the scoped card query finds no card", async () => {
    const findFirst = vi.fn().mockResolvedValue(null);
    mockPrisma({ card: { findFirst } });

    const { getCardForUser } = await import("../../src/lib/db/cards");

    await expect(getCardForUser("card-1", "user-1")).resolves.toBeNull();
    expect(findFirst).toHaveBeenCalledWith({
      where: {
        id: "card-1",
        deck: {
          userId: "user-1"
        }
      }
    });
  });
});
