import "server-only";

import { fal } from "@fal-ai/client";

import { env } from "../../env";
import { decorateFluxPrompt } from "./prompt";

const FAL_MODEL = "fal-ai/flux/schnell";
const FAL_TIMEOUT_MS = 60_000;

export class FalNotConfiguredError extends Error {
  constructor() {
    super("Image provider is not configured.");
    this.name = "FalNotConfiguredError";
  }
}

export class FalProviderError extends Error {
  constructor(message = "Image provider request failed.") {
    super(message);
    this.name = "FalProviderError";
  }
}

type FalImageResult = {
  url: string;
  contentType: string;
};

type FalSubscribeResult = {
  data?: unknown;
};

function isObject(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null;
}

function extractImage(result: unknown): FalImageResult {
  const payload = isObject(result) && "data" in result ? (result as FalSubscribeResult).data : result;
  const images = isObject(payload) ? payload.images : undefined;
  const firstImage = Array.isArray(images) ? images[0] : undefined;

  if (!isObject(firstImage) || typeof firstImage.url !== "string") {
    throw new FalProviderError("Image provider returned no image URL.");
  }

  const contentType =
    typeof firstImage.content_type === "string"
      ? firstImage.content_type
      : typeof firstImage.contentType === "string"
        ? firstImage.contentType
        : "image/png";

  return {
    url: firstImage.url,
    contentType
  };
}

async function withTimeout<T>(operation: Promise<T>) {
  let timeoutId: ReturnType<typeof setTimeout> | undefined;
  const timeout = new Promise<never>((_, reject) => {
    timeoutId = setTimeout(() => {
      reject(new FalProviderError("Image provider request timed out."));
    }, FAL_TIMEOUT_MS);
  });

  try {
    return await Promise.race([operation, timeout]);
  } finally {
    if (timeoutId) {
      clearTimeout(timeoutId);
    }
  }
}

export async function generateFluxImage(imagePrompt: string): Promise<FalImageResult> {
  if (!env.FAL_KEY) {
    throw new FalNotConfiguredError();
  }

  fal.config({
    credentials: env.FAL_KEY
  });

  try {
    const result = await withTimeout(
      fal.subscribe(FAL_MODEL, {
        input: {
          prompt: decorateFluxPrompt(imagePrompt),
          num_images: 1,
          output_format: "png",
          enable_safety_checker: true
        }
      })
    );

    return extractImage(result);
  } catch (error) {
    if (error instanceof FalNotConfiguredError || error instanceof FalProviderError) {
      throw error;
    }

    throw new FalProviderError();
  }
}
