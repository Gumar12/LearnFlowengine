import { z } from "zod";

import { createDeckWithCardsSchema } from "../../validation/decks";

const nonEmptyString = z.string().trim().min(1);
const promptShortText = nonEmptyString.max(200);
const expertPrompt = nonEmptyString.max(5000);

export class AIInvalidJsonError extends Error {
  readonly code = "AI_INVALID_JSON";

  constructor(message = "AI response was not valid deck JSON.") {
    super(message);
    this.name = "AIInvalidJsonError";
  }
}

export const learningProfileSchema = z
  .object({
    topic: promptShortText,
    level: z.enum(["beginner", "intermediate", "advanced"]),
    expert_prompt: expertPrompt
  })
  .strict();

export const generatedDeckOutputSchema = createDeckWithCardsSchema;

export const generateDeckRouteRequestSchema = z
  .object({
    profile: learningProfileSchema,
    source: nonEmptyString.max(5000)
  })
  .strict();

export type LearningProfile = z.infer<typeof learningProfileSchema>;
export type GeneratedDeckOutput = z.infer<typeof generatedDeckOutputSchema>;
export type GenerateDeckRouteRequest = z.infer<typeof generateDeckRouteRequestSchema>;
