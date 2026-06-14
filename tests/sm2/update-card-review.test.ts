import { beforeEach, describe, expect, it, vi } from "vitest";

let findFirst: ReturnType<typeof vi.fn>;
let update: ReturnType<typeof vi.fn>;
let updateMany: ReturnType<typeof vi.fn>;

const updatedCard = {
  id: "card-1",
  deckId: "deck-1",
  title: "Card",
  type: "FLASHCARD",
  content: { question: "Q", answer: "A" },
  imageUrl: null,
  imagePrompt: null,
  imageStatus: "PENDING",
  imageError: null,
  repetitions: 2,
  interval: 6,
  easeFactor: 2.6,
  nextReviewDate: new Date("2026-06-01T00:00:00.000Z"),
  createdAt: new Date("2026-01-01T00:00:00.000Z")
};

describe("updateCardReview", () => {
  beforeEach(() => {
    vi.resetModules();
    vi.clearAllMocks();
    findFirst = vi.fn().mockResolvedValue(updatedCard);
    update = vi.fn().mockResolvedValue(updatedCard);
    updateMany = vi.fn().mockResolvedValue({ count: 1 });

    vi.doMock("server-only", () => ({}));
    vi.doMock("../../src/lib/db/prisma", () => ({
      prisma: {
        card: {
          findFirst,
          update,
          updateMany
        }
      }
    }));
  });

  it("writes review data with a user-scoped predicate and rereads the scoped card", async () => {
    const { updateCardReview } = await import("../../src/lib/db/decks");
    const review = {
      repetitions: 2,
      interval: 6,
      easeFactor: 2.6,
      nextReviewDate: new Date("2026-06-01T00:00:00.000Z")
    };

    const result = await updateCardReview("card-1", "user-1", review);

    expect(result).toEqual(updatedCard);
    expect(updateMany).toHaveBeenCalledWith({
      where: {
        id: "card-1",
        deck: {
          userId: "user-1"
        }
      },
      data: review
    });
    expect(update).not.toHaveBeenCalled();
    expect(findFirst).toHaveBeenLastCalledWith({
      where: {
        id: "card-1",
        deck: {
          userId: "user-1"
        }
      }
    });
  });
});
