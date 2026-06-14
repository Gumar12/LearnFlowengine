import "server-only";

import { getCardForUser, setCardImageStatus } from "../../db/cards";
import { prisma } from "../../db/prisma";
import { generateFluxImage } from "./fal-client";
import { uploadProviderImage } from "../../storage/images";

type ImageJobResult =
  | {
      status: "READY";
      imageUrl: string;
    }
  | {
      status: "FAILED";
      imageError: string;
    }
  | {
      status: "SKIPPED";
      reason: string;
    };

function sanitizeImageError(error: unknown) {
  const name = error instanceof Error ? error.name : "";
  const message = error instanceof Error ? error.message : "";

  if (name === "FalNotConfiguredError" || message.includes("FAL_KEY")) {
    return "Image provider is not configured.";
  }

  if (name === "FalProviderError") {
    return "Image provider request failed.";
  }

  if (message === "Image provider returned no image.") {
    return "Image provider returned no image.";
  }

  if (name === "ImageStorageError" || message.toLowerCase().includes("storage")) {
    return "Image generation failed during storage upload.";
  }

  return "Image generation failed.";
}

function isProviderImage(value: unknown): value is { url: string; contentType?: string } {
  return (
    typeof value === "object" &&
    value !== null &&
    "url" in value &&
    typeof (value as { url?: unknown }).url === "string" &&
    (value as { url: string }).url.trim().length > 0
  );
}

async function claimImageJob(cardId: string, userId: string) {
  const result = await prisma.card.updateMany({
    where: {
      id: cardId,
      imageStatus: { in: ["PENDING", "FAILED"] },
      deck: { userId }
    },
    data: {
      imageStatus: "GENERATING",
      imageUrl: null,
      imageError: null
    }
  });

  return result.count === 1;
}

export async function processImageJob(cardId: string, userId: string): Promise<ImageJobResult> {
  const card = await getCardForUser(cardId, userId);

  if (!card) {
    return { status: "SKIPPED", reason: "Card not found." };
  }

  if (!card.imagePrompt) {
    return { status: "SKIPPED", reason: "Card has no image prompt." };
  }

  if (card.imageStatus !== "PENDING" && card.imageStatus !== "FAILED") {
    return { status: "SKIPPED", reason: "Card is not eligible for image generation." };
  }

  const claimed = await claimImageJob(cardId, userId);

  if (!claimed) {
    return { status: "SKIPPED", reason: "Card is already claimed for image generation." };
  }

  try {
    const providerImage = await generateFluxImage(card.imagePrompt);

    if (!isProviderImage(providerImage)) {
      throw new Error("Image provider returned no image.");
    }

    const imageUrl = await uploadProviderImage(cardId, providerImage);

    await setCardImageStatus(cardId, userId, "READY", { imageUrl });

    return { status: "READY", imageUrl };
  } catch (error) {
    const imageError = sanitizeImageError(error);
    await setCardImageStatus(cardId, userId, "FAILED", { imageError });

    return { status: "FAILED", imageError };
  }
}
