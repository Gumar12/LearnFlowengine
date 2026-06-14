import { z } from "zod";

import { CARD_TYPES, IMAGE_STATUSES } from "../domain/cards";

const nonEmptyString = z.string().trim().min(1);
const isoDateTimeString = z
  .string()
  .datetime({ offset: true })
  .transform((value, context) => {
    const date = new Date(value);

    if (Number.isNaN(date.getTime())) {
      context.addIssue({
        code: z.ZodIssueCode.custom,
        message: "nextReviewDate must be a real ISO datetime"
      });

      return z.NEVER;
    }

    return date;
  });
const validDate = z.date().refine((value) => !Number.isNaN(value.getTime()), {
  message: "nextReviewDate must be a real Date"
});
const PRISMA_INT_MAX = 2147483647;
const MIN_EASE_FACTOR = 1.3;
const MAX_FILL_PLACEHOLDERS = 20;
const MAX_TERMINAL_COMMAND_LENGTH = 300;
const MAX_TERMINAL_ACCEPTED_COMMANDS = 10;
const MAX_TERMINAL_PUZZLE_BLOCKS = 30;
const finiteNonNegativeInteger = z.number().finite().int().min(0).max(PRISMA_INT_MAX);
const finiteEaseFactor = z.number().finite().min(MIN_EASE_FACTOR);
const httpImageUrl = z
  .string()
  .url()
  .refine((value) => {
    try {
      const protocol = new URL(value).protocol;
      return protocol === "http:" || protocol === "https:";
    } catch {
      return false;
    }
  }, { message: "imageUrl must be an http or https URL" });
const safeImageError = z
  .string()
  .trim()
  .min(1)
  .max(500)
  .refine((value) => !/[\u0000-\u001f\u007f<>]/.test(value), {
    message: "imageError contains unsafe characters"
  });

const terminalCommandPart = z
  .string()
  .min(1)
  .max(100)
  .refine((value) => value.trim() === value && value.trim().length > 0, {
    message: "terminal command parts must not require trimming"
  })
  .refine((value) => !/[\u0000-\u001f\u007f]/.test(value), {
    message: "terminal command parts contain unsafe characters"
  });
const terminalAcceptedCommand = z
  .string()
  .min(1)
  .max(MAX_TERMINAL_COMMAND_LENGTH)
  .refine((value) => value.trim() === value && value.trim().length > 0, {
    message: "acceptedCommands must not require trimming"
  })
  .refine((value) => !/[\u0000-\u001f\u007f]/.test(value), {
    message: "acceptedCommands contain unsafe characters"
  });
const fillBlankAnswers = z.record(z.string().regex(/^[1-9]\d?$/), nonEmptyString);

function extractFillPlaceholderKeys(codeTemplate: string) {
  const bracketTokens = codeTemplate.match(/\[[^\]]*\]/g) ?? [];
  const invalidToken = bracketTokens.find((token) => !/^\[\s*[1-9]\d?\s*\]$/.test(token));
  const templateOutsidePlaceholders = codeTemplate.replace(/\[\s*[1-9]\d?\s*\]/g, "");

  if (invalidToken || /[\[\]]/.test(templateOutsidePlaceholders)) {
    return { keys: new Set<string>(), error: "codeTemplate contains an unsupported placeholder" };
  }

  const keys = new Set<string>();
  let placeholderCount = 0;
  const placeholderPattern = /\[\s*([1-9]\d?)\s*\]/g;
  let match: RegExpExecArray | null;

  while ((match = placeholderPattern.exec(codeTemplate)) !== null) {
    placeholderCount += 1;
    keys.add(match[1]);
  }

  if (keys.size === 0) {
    return { keys, error: "codeTemplate must include at least one placeholder" };
  }

  if (placeholderCount > MAX_FILL_PLACEHOLDERS) {
    return { keys, error: `codeTemplate cannot include more than ${MAX_FILL_PLACEHOLDERS} placeholders` };
  }

  return { keys, error: null };
}

export const cardTypeSchema = z.enum(CARD_TYPES);

export const imageStatusSchema = z.enum(IMAGE_STATUSES);

export const cardImageUpdateSchema = z.discriminatedUnion("status", [
  z
    .object({
      status: z.literal("READY"),
      imageUrl: httpImageUrl,
      imageError: safeImageError.nullish()
    })
    .strict(),
  z
    .object({
      status: z.literal("FAILED"),
      imageUrl: z.null().optional(),
      imageError: safeImageError.nullish()
    })
    .strict(),
  z
    .object({
      status: z.literal("PENDING"),
      imageUrl: z.null().optional(),
      imageError: z.null().optional()
    })
    .strict(),
  z
    .object({
      status: z.literal("GENERATING"),
      imageUrl: z.null().optional(),
      imageError: z.null().optional()
    })
    .strict()
]);

export const flashcardContentSchema = z
  .object({
    question: nonEmptyString,
    answer: nonEmptyString
  })
  .strict();

export const quizContentSchema = z
  .object({
    question: nonEmptyString,
    options: z.array(nonEmptyString).min(2).max(8),
    correctIndex: z.number().int().min(0),
    explanation: nonEmptyString
  })
  .strict()
  .refine((value) => value.correctIndex < value.options.length, {
    message: "correctIndex must refer to an existing option",
    path: ["correctIndex"]
  });

export const terminalPuzzleContentSchema = z
  .object({
    instruction: nonEmptyString,
    puzzleBlocks: z.array(terminalCommandPart).nonempty().max(MAX_TERMINAL_PUZZLE_BLOCKS),
    acceptedCommands: z.array(terminalAcceptedCommand).nonempty().max(MAX_TERMINAL_ACCEPTED_COMMANDS).optional()
  })
  .strict()
  .refine((value) => value.puzzleBlocks.join(" ").length <= MAX_TERMINAL_COMMAND_LENGTH, {
    message: "puzzleBlocks produce an overlarge terminal command",
    path: ["puzzleBlocks"]
  });

export const fillBlanksContentSchema = z
  .object({
    codeTemplate: nonEmptyString.max(5000),
    answers: fillBlankAnswers,
    explanation: nonEmptyString
  })
  .strict()
  .superRefine((value, context) => {
    const { keys: placeholderKeys, error } = extractFillPlaceholderKeys(value.codeTemplate);

    if (error) {
      context.addIssue({
        code: z.ZodIssueCode.custom,
        message: error,
        path: ["codeTemplate"]
      });
      return;
    }

    const answerKeys = Object.keys(value.answers);
    const missingAnswers = [...placeholderKeys].filter((key) => !Object.hasOwn(value.answers, key));
    const extraAnswers = answerKeys.filter((key) => !placeholderKeys.has(key));

    if (missingAnswers.length > 0 || extraAnswers.length > 0) {
      context.addIssue({
        code: z.ZodIssueCode.custom,
        message: "answers keys must exactly match codeTemplate placeholders",
        path: ["answers"]
      });
    }
  });

export const spotFlawContentSchema = z
  .object({
    codeLines: z.array(z.string()).nonempty(),
    flawedLineIndex: z.number().int().min(0),
    vulnerabilityName: nonEmptyString,
    explanation: nonEmptyString
  })
  .strict()
  .refine((value) => value.flawedLineIndex < value.codeLines.length, {
    message: "flawedLineIndex must refer to an existing code line",
    path: ["flawedLineIndex"]
  });

export const cardContentSchemas = {
  FLASHCARD: flashcardContentSchema,
  QUIZ: quizContentSchema,
  TERMINAL_PUZZLE: terminalPuzzleContentSchema,
  FILL_BLANKS: fillBlanksContentSchema,
  SPOT_FLAW: spotFlawContentSchema
} as const;

export const generatedCardSchema = z
  .discriminatedUnion("type", [
    z
      .object({
        type: z.literal("FLASHCARD"),
        title: nonEmptyString,
        content: flashcardContentSchema,
        image_prompt: nonEmptyString
      })
      .strict(),
    z
      .object({
        type: z.literal("QUIZ"),
        title: nonEmptyString,
        content: quizContentSchema,
        image_prompt: nonEmptyString
      })
      .strict(),
    z
      .object({
        type: z.literal("TERMINAL_PUZZLE"),
        title: nonEmptyString,
        content: terminalPuzzleContentSchema,
        image_prompt: nonEmptyString
      })
      .strict(),
    z
      .object({
        type: z.literal("FILL_BLANKS"),
        title: nonEmptyString,
        content: fillBlanksContentSchema,
        image_prompt: nonEmptyString
      })
      .strict(),
    z
      .object({
        type: z.literal("SPOT_FLAW"),
        title: nonEmptyString,
        content: spotFlawContentSchema,
        image_prompt: nonEmptyString
      })
      .strict()
  ])
  .refine((value) => cardContentSchemas[value.type].safeParse(value.content).success, {
    message: "content must match card type",
    path: ["content"]
  });

export const generatedDeckSchema = z
  .object({
    cards: z.array(generatedCardSchema).min(1)
  })
  .strict();

export const mvpGeneratedDeckSchema = z
  .object({
    cards: z.array(generatedCardSchema).length(10)
  })
  .strict()
  .refine((value) => new Set(value.cards.map((card) => card.type)).size >= 3, {
    message: "deck must include at least three card types",
    path: ["cards"]
  });

export const cardReviewSchema = z
  .object({
    repetitions: finiteNonNegativeInteger,
    interval: finiteNonNegativeInteger,
    easeFactor: finiteEaseFactor,
    nextReviewDate: z.union([validDate, isoDateTimeString])
  })
  .strict();

const cardResponseBaseSchema = z.object({
  id: nonEmptyString,
  deckId: nonEmptyString,
  title: nonEmptyString,
  imageUrl: z.string().url().nullable(),
  imagePrompt: z.string().nullable(),
  imageStatus: imageStatusSchema,
  imageError: z.string().nullable(),
  repetitions: finiteNonNegativeInteger,
  interval: finiteNonNegativeInteger,
  easeFactor: finiteEaseFactor,
  nextReviewDate: validDate,
  createdAt: validDate
});

export const cardResponseSchema = z.discriminatedUnion("type", [
  cardResponseBaseSchema
    .extend({
      type: z.literal("FLASHCARD"),
      content: flashcardContentSchema
    })
    .strict(),
  cardResponseBaseSchema
    .extend({
      type: z.literal("QUIZ"),
      content: quizContentSchema
    })
    .strict(),
  cardResponseBaseSchema
    .extend({
      type: z.literal("TERMINAL_PUZZLE"),
      content: terminalPuzzleContentSchema
    })
    .strict(),
  cardResponseBaseSchema
    .extend({
      type: z.literal("FILL_BLANKS"),
      content: fillBlanksContentSchema
    })
    .strict(),
  cardResponseBaseSchema
    .extend({
      type: z.literal("SPOT_FLAW"),
      content: spotFlawContentSchema
    })
    .strict()
]);

export function parseCardResponse(card: unknown) {
  return cardResponseSchema.parse(card);
}

export const deckWithCardsResponseSchema = z
  .object({
    id: nonEmptyString,
    title: nonEmptyString,
    description: nonEmptyString,
    userId: nonEmptyString,
    createdAt: validDate,
    cards: z.array(cardResponseSchema)
  })
  .strict();

export function parseDeckWithCardsResponse(deck: unknown) {
  return deckWithCardsResponseSchema.parse(deck);
}

export type GeneratedCardInput = z.infer<typeof generatedCardSchema>;
export type GeneratedDeckInput = z.infer<typeof generatedDeckSchema>;
export type CardReviewInput = z.infer<typeof cardReviewSchema>;
export type CardImageUpdateInput = z.infer<typeof cardImageUpdateSchema>;
