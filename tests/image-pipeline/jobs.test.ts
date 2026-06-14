import { beforeEach, describe, expect, it, vi } from "vitest";

let updateMany: ReturnType<typeof vi.fn>;

const baseCard = {
  id: "card-1",
  deckId: "deck-1",
  title: "Backpropagation",
  type: "FLASHCARD",
  content: { question: "Q", answer: "A" },
  imageUrl: null,
  imagePrompt: "gradient descent diagram",
  imageStatus: "PENDING",
  imageError: null,
  repetitions: 0,
  interval: 0,
  easeFactor: 2.5,
  nextReviewDate: new Date("2026-01-01T00:00:00.000Z"),
  createdAt: new Date("2026-01-01T00:00:00.000Z")
};

describe("image job processor", () => {
  beforeEach(() => {
    vi.resetModules();
    vi.clearAllMocks();
    updateMany = vi.fn().mockResolvedValue({ count: 1 });
    vi.doMock("../../src/lib/db/prisma", () => ({ prisma: { card: { updateMany } } }));
  });

  it("transitions PENDING to GENERATING to READY and stores only the permanent storage URL", async () => {
    const getCardForUser = vi.fn().mockResolvedValue(baseCard);
    const setCardImageStatus = vi.fn().mockResolvedValue(baseCard);
    const generateFluxImage = vi.fn().mockResolvedValue({
      url: "https://provider.example/tmp/card-1.png",
      contentType: "image/png"
    });
    const uploadProviderImage = vi.fn().mockResolvedValue("https://cdn.example/images/card-1.png");

    vi.doMock("server-only", () => ({}));
    vi.doMock("../../src/lib/db/cards", () => ({ getCardForUser, setCardImageStatus }));
    vi.doMock("../../src/lib/ai/images/fal-client", () => ({ generateFluxImage }));
    vi.doMock("../../src/lib/storage/images", () => ({ uploadProviderImage }));

    const { processImageJob } = await import("../../src/lib/ai/images/jobs");
    const result = await processImageJob("card-1", "user-1");

    expect(result).toEqual({ status: "READY", imageUrl: "https://cdn.example/images/card-1.png" });
    expect(updateMany).toHaveBeenCalledWith({
      where: {
        id: "card-1",
        imageStatus: { in: ["PENDING", "FAILED"] },
        deck: { userId: "user-1" }
      },
      data: {
        imageStatus: "GENERATING",
        imageUrl: null,
        imageError: null
      }
    });
    expect(setCardImageStatus).toHaveBeenNthCalledWith(1, "card-1", "user-1", "READY", {
      imageUrl: "https://cdn.example/images/card-1.png"
    });
    expect(setCardImageStatus).not.toHaveBeenCalledWith(
      expect.anything(),
      expect.anything(),
      "READY",
      expect.objectContaining({ imageUrl: "https://provider.example/tmp/card-1.png" })
    );
  });

  it("marks the card FAILED when storage upload fails", async () => {
    const getCardForUser = vi.fn().mockResolvedValue(baseCard);
    const setCardImageStatus = vi.fn().mockResolvedValue(baseCard);
    const generateFluxImage = vi.fn().mockResolvedValue({
      url: "https://provider.example/tmp/card-1.png",
      contentType: "image/png"
    });
    const uploadProviderImage = vi.fn().mockRejectedValue(new Error("storage secret leaked"));

    vi.doMock("server-only", () => ({}));
    vi.doMock("../../src/lib/db/cards", () => ({ getCardForUser, setCardImageStatus }));
    vi.doMock("../../src/lib/ai/images/fal-client", () => ({ generateFluxImage }));
    vi.doMock("../../src/lib/storage/images", () => ({ uploadProviderImage }));

    const { processImageJob } = await import("../../src/lib/ai/images/jobs");
    const result = await processImageJob("card-1", "user-1");

    expect(result.status).toBe("FAILED");
    expect(setCardImageStatus).toHaveBeenNthCalledWith(
      1,
      "card-1",
      "user-1",
      "FAILED",
      expect.objectContaining({ imageError: expect.stringContaining("Image generation failed") })
    );
  });

  it("marks the card FAILED when the provider is not configured", async () => {
    const getCardForUser = vi.fn().mockResolvedValue(baseCard);
    const setCardImageStatus = vi.fn().mockResolvedValue(baseCard);
    const generateFluxImage = vi.fn().mockRejectedValue(new Error("FAL_KEY is not configured"));
    const uploadProviderImage = vi.fn();

    vi.doMock("server-only", () => ({}));
    vi.doMock("../../src/lib/db/cards", () => ({ getCardForUser, setCardImageStatus }));
    vi.doMock("../../src/lib/ai/images/fal-client", () => ({ generateFluxImage }));
    vi.doMock("../../src/lib/storage/images", () => ({ uploadProviderImage }));

    const { processImageJob } = await import("../../src/lib/ai/images/jobs");
    const result = await processImageJob("card-1", "user-1");

    expect(result.status).toBe("FAILED");
    expect(uploadProviderImage).not.toHaveBeenCalled();
    expect(setCardImageStatus).toHaveBeenNthCalledWith(
      1,
      "card-1",
      "user-1",
      "FAILED",
      expect.objectContaining({ imageError: expect.stringContaining("Image provider is not configured") })
    );
  });

  it("marks the card FAILED with a safe error when the provider fails without storing provider URLs", async () => {
    const getCardForUser = vi.fn().mockResolvedValue(baseCard);
    const setCardImageStatus = vi.fn().mockResolvedValue(baseCard);
    const generateFluxImage = vi.fn().mockRejectedValue(new Error("upstream https://fal.media/private/key failed"));
    const uploadProviderImage = vi.fn();

    vi.doMock("server-only", () => ({}));
    vi.doMock("../../src/lib/db/cards", () => ({ getCardForUser, setCardImageStatus }));
    vi.doMock("../../src/lib/ai/images/fal-client", () => ({ generateFluxImage }));
    vi.doMock("../../src/lib/storage/images", () => ({ uploadProviderImage }));

    const { processImageJob } = await import("../../src/lib/ai/images/jobs");
    const result = await processImageJob("card-1", "user-1");

    expect(result).toEqual({ status: "FAILED", imageError: "Image generation failed." });
    expect(uploadProviderImage).not.toHaveBeenCalled();
    expect(setCardImageStatus).toHaveBeenLastCalledWith("card-1", "user-1", "FAILED", {
      imageError: "Image generation failed."
    });
    expect(JSON.stringify(result)).not.toContain("fal.media");
    expect(JSON.stringify(setCardImageStatus.mock.calls)).not.toContain("fal.media");
  });

  it("marks the card FAILED when the provider returns no usable image", async () => {
    const getCardForUser = vi.fn().mockResolvedValue(baseCard);
    const setCardImageStatus = vi.fn().mockResolvedValue(baseCard);
    const generateFluxImage = vi.fn().mockResolvedValue(null);
    const uploadProviderImage = vi.fn();

    vi.doMock("server-only", () => ({}));
    vi.doMock("../../src/lib/db/cards", () => ({ getCardForUser, setCardImageStatus }));
    vi.doMock("../../src/lib/ai/images/fal-client", () => ({ generateFluxImage }));
    vi.doMock("../../src/lib/storage/images", () => ({ uploadProviderImage }));

    const { processImageJob } = await import("../../src/lib/ai/images/jobs");
    const result = await processImageJob("card-1", "user-1");

    expect(result).toEqual({ status: "FAILED", imageError: "Image provider returned no image." });
    expect(uploadProviderImage).not.toHaveBeenCalled();
    expect(setCardImageStatus).toHaveBeenLastCalledWith("card-1", "user-1", "FAILED", {
      imageError: "Image provider returned no image."
    });
  });

  it("uses a conditional claim so duplicate workers do not both generate and upload", async () => {
    const getCardForUser = vi.fn().mockResolvedValue(baseCard);
    const setCardImageStatus = vi.fn().mockResolvedValue(baseCard);
    const generateFluxImage = vi.fn().mockResolvedValue({
      url: "https://fal.media/files/card-1.png",
      contentType: "image/png"
    });
    const uploadProviderImage = vi.fn().mockResolvedValue("https://cdn.example/images/card-1.png");
    updateMany.mockResolvedValueOnce({ count: 1 }).mockResolvedValueOnce({ count: 0 });

    vi.doMock("server-only", () => ({}));
    vi.doMock("../../src/lib/db/cards", () => ({ getCardForUser, setCardImageStatus }));
    vi.doMock("../../src/lib/ai/images/fal-client", () => ({ generateFluxImage }));
    vi.doMock("../../src/lib/storage/images", () => ({ uploadProviderImage }));

    const { processImageJob } = await import("../../src/lib/ai/images/jobs");
    const first = await processImageJob("card-1", "user-1");
    const second = await processImageJob("card-1", "user-1");

    expect(first).toEqual({ status: "READY", imageUrl: "https://cdn.example/images/card-1.png" });
    expect(second).toEqual({ status: "SKIPPED", reason: "Card is already claimed for image generation." });
    expect(updateMany).toHaveBeenCalledWith({
      where: {
        id: "card-1",
        imageStatus: { in: ["PENDING", "FAILED"] },
        deck: { userId: "user-1" }
      },
      data: {
        imageStatus: "GENERATING",
        imageUrl: null,
        imageError: null
      }
    });
    expect(generateFluxImage).toHaveBeenCalledTimes(1);
    expect(uploadProviderImage).toHaveBeenCalledTimes(1);
  });
});
