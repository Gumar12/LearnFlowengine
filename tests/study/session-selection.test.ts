import { beforeEach, describe, expect, it, vi } from "vitest";

import { rankStudySessionCards } from "../../src/lib/study/session-selection";

const now = new Date("2026-05-26T12:00:00.000Z");
const createdAt = new Date("2026-05-01T00:00:00.000Z");

function studyCard(
  id: string,
  options: Partial<{
    repetitions: number;
    interval: number;
    easeFactor: number;
    nextReviewDate: Date;
    createdAt: Date;
  }> = {}
) {
  return {
    id,
    repetitions: options.repetitions ?? 3,
    interval: options.interval ?? 7,
    easeFactor: options.easeFactor ?? 2.5,
    nextReviewDate: options.nextReviewDate ?? new Date("2026-05-26T08:00:00.000Z"),
    createdAt: options.createdAt ?? createdAt
  };
}

function dbCard(
  id: string,
  options: Partial<{
    repetitions: number;
    interval: number;
    easeFactor: number;
    nextReviewDate: Date;
  }> = {}
) {
  return {
    ...studyCard(id, options),
    deckId: "deck-1",
    title: id,
    type: "FLASHCARD",
    content: { question: "Q", answer: "A" },
    imageUrl: null,
    imagePrompt: null,
    imageStatus: "PENDING",
    imageError: null,
    deck: {
      id: "deck-1",
      title: "Deck",
      description: "Description",
      userId: "user-1",
      createdAt
    }
  };
}

describe("rankStudySessionCards", () => {
  it("prioritizes overdue, due today, weak cards, recent mistake proxies, established cards, then new cards", () => {
    const cards = [
      studyCard("new", { repetitions: 0, interval: 0 }),
      studyCard("mistake-proxy", { repetitions: 0, interval: 1 }),
      studyCard("overdue", { nextReviewDate: new Date("2026-05-25T23:00:00.000Z") }),
      studyCard("established"),
      studyCard("weak", { easeFactor: 1.8 })
    ];

    const ranked = rankStudySessionCards(cards, now);

    expect(ranked.map((card) => card.id)).toEqual([
      "overdue",
      "weak",
      "mistake-proxy",
      "established",
      "new"
    ]);
    expect(cards.map((card) => card.id)).toEqual([
      "new",
      "mistake-proxy",
      "overdue",
      "established",
      "weak"
    ]);
  });
});

describe("listDueReviewCardsForUser study selection", () => {
  beforeEach(() => {
    vi.resetModules();
    vi.clearAllMocks();
  });

  it("keeps user ownership scoping and returns due cards in study priority order", async () => {
    const findMany = vi.fn().mockResolvedValue([
      dbCard("new", { repetitions: 0, interval: 0 }),
      dbCard("overdue", { nextReviewDate: new Date("2026-05-25T23:00:00.000Z") }),
      dbCard("weak", { easeFactor: 1.8 })
    ]);

    vi.doMock("server-only", () => ({}));
    vi.doMock("../../src/lib/db/prisma", () => ({
      prisma: {
        card: {
          findMany
        }
      }
    }));

    const { listDueReviewCardsForUser } = await import("../../src/lib/db/cards");

    const cards = await listDueReviewCardsForUser("user-1", now);

    expect(cards.map((card) => card.id)).toEqual(["overdue", "weak", "new"]);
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
});
