import { beforeEach, describe, expect, it, vi } from "vitest";

vi.mock("server-only", () => ({}));

const enqueueImageJobs = vi.fn();

vi.mock("../../src/lib/ai/images/queue", () => ({
  enqueueImageJobs
}));

const baseCard = {
  deckId: "deck-1",
  type: "FLASHCARD",
  title: "Card",
  content: { question: "Question?", answer: "Answer." },
  imageUrl: null,
  imageError: null,
  repetitions: 0,
  interval: 0,
  easeFactor: 2.5,
  nextReviewDate: new Date("2026-05-26T00:00:00.000Z"),
  createdAt: new Date("2026-05-26T00:00:00.000Z")
} as const;

type TestImageStatus = "PENDING" | "FAILED" | "READY" | "GENERATING";
type TestCardInput = Partial<typeof baseCard> & {
  id: string;
  imagePrompt: string | null;
  imageStatus: TestImageStatus;
};

function deckWithCards(cards: TestCardInput[]) {
  return {
    id: "deck-1",
    title: "Generated deck",
    description: "Generated deck description.",
    userId: "user-1",
    createdAt: new Date("2026-05-26T00:00:00.000Z"),
    cards: cards.map((card) => ({
      ...baseCard,
      ...card
    }))
  };
}

describe("enqueueGeneratedDeckImages", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    enqueueImageJobs.mockResolvedValue({ queued: 0, mode: "local" });
  });

  it("passes persisted generated card ids with image prompts and pending or failed image status to the image queue", async () => {
    const { enqueueGeneratedDeckImages } = await import("../../src/lib/ai/text/image-queue");

    await enqueueGeneratedDeckImages(
      deckWithCards([
        { id: "card-1", imagePrompt: "diagram", imageStatus: "PENDING" },
        { id: "card-2", imagePrompt: "flowchart", imageStatus: "FAILED" },
        { id: "card-3", imagePrompt: null, imageStatus: "PENDING" },
        { id: "card-4", imagePrompt: "ready art", imageStatus: "READY" },
        { id: "card-5", imagePrompt: "in progress", imageStatus: "GENERATING" }
      ])
    );

    expect(enqueueImageJobs).toHaveBeenCalledTimes(1);
    expect(enqueueImageJobs).toHaveBeenCalledWith(["card-1", "card-2"], "user-1");
  });

  it("does not call the image queue when no persisted cards are eligible", async () => {
    const { enqueueGeneratedDeckImages } = await import("../../src/lib/ai/text/image-queue");

    await enqueueGeneratedDeckImages(
      deckWithCards([
        { id: "card-1", imagePrompt: null, imageStatus: "PENDING" },
        { id: "card-2", imagePrompt: "ready art", imageStatus: "READY" },
        { id: "card-3", imagePrompt: "in progress", imageStatus: "GENERATING" }
      ])
    );

    expect(enqueueImageJobs).not.toHaveBeenCalled();
  });
});
