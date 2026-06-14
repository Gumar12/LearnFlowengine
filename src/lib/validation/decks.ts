import { z } from "zod";

import { generatedCardSchema } from "./cards";

const nonEmptyString = z.string().trim().min(1);

export const profileResponseSchema = z
  .object({
    id: nonEmptyString,
    email: z.string().email(),
    createdAt: z.date()
  })
  .strict();

export const generateDeckRequestSchema = z
  .object({
    topic: nonEmptyString,
    audience: nonEmptyString.optional(),
    difficulty: z.enum(["beginner", "intermediate", "advanced"]).optional()
  })
  .strict();

export const createDeckSchema = z
  .object({
    title: nonEmptyString,
    description: nonEmptyString,
    cards: z.array(generatedCardSchema).min(1)
  })
  .strict();

export const createDeckWithCardsSchema = z
  .object({
    title: nonEmptyString,
    description: nonEmptyString,
    cards: z.array(generatedCardSchema).length(10)
  })
  .strict()
  .refine((value) => new Set(value.cards.map((card) => card.type)).size >= 3, {
    message: "deck must include at least three card types",
    path: ["cards"]
  });

export const deckResponseSchema = z
  .object({
    id: nonEmptyString,
    title: nonEmptyString,
    description: nonEmptyString,
    userId: nonEmptyString,
    createdAt: z.date()
  })
  .strict();

export type GenerateDeckRequest = z.infer<typeof generateDeckRequestSchema>;
export type CreateDeckInput = z.infer<typeof createDeckSchema>;
export type CreateDeckWithCardsInput = z.infer<typeof createDeckWithCardsSchema>;
