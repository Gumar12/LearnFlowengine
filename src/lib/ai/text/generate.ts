import "server-only";

import { createDeckWithCards } from "../../db/decks";
import { callDeepSeekJson, DeepSeekInvalidJsonError, type DeepSeekJsonPrompt } from "./deepseek";
import { enqueueGeneratedDeckImages } from "./image-queue";
import { buildGenerateDeckPrompt } from "./prompts";
import {
  AIInvalidJsonError,
  generatedDeckOutputSchema,
  learningProfileSchema,
  type GenerateDeckRouteRequest,
  type GeneratedDeckOutput,
  type LearningProfile
} from "./schemas";

export {
  AIInvalidJsonError,
  generatedDeckOutputSchema,
  learningProfileSchema
} from "./schemas";

type GenerateDeckInput = GenerateDeckRouteRequest & {
  userId: string;
  profile: LearningProfile;
};

type GenerateDeckDependencies = {
  callDeepSeekJson?: (prompt: DeepSeekJsonPrompt) => Promise<unknown>;
  createDeckWithCards?: typeof createDeckWithCards;
  enqueueGeneratedDeckImages?: typeof enqueueGeneratedDeckImages;
};

const MAX_AI_ATTEMPTS = 3;

function isInvalidJsonError(error: unknown) {
  return error instanceof DeepSeekInvalidJsonError || error instanceof AIInvalidJsonError;
}

async function getValidDeckFromAi(
  input: GenerateDeckInput,
  dependencies: Required<Pick<GenerateDeckDependencies, "callDeepSeekJson">>
): Promise<GeneratedDeckOutput> {
  const prompt = buildGenerateDeckPrompt(input);

  for (let attempt = 0; attempt < MAX_AI_ATTEMPTS; attempt += 1) {
    let rawDeck: unknown;

    try {
      rawDeck = await dependencies.callDeepSeekJson(prompt);
    } catch (error) {
      if (isInvalidJsonError(error)) {
        continue;
      }

      throw error;
    }

    const parsedDeck = generatedDeckOutputSchema.safeParse(rawDeck);

    if (parsedDeck.success) {
      return parsedDeck.data;
    }
  }

  throw new AIInvalidJsonError("AI response did not match the generated deck schema.");
}

export async function generateDeckForUser(input: GenerateDeckInput, dependencies: GenerateDeckDependencies = {}) {
  const profileResult = learningProfileSchema.safeParse(input.profile);

  if (!profileResult.success) {
    throw new AIInvalidJsonError("Generate request profile did not match schema.");
  }

  const deck = await getValidDeckFromAi(input, {
    callDeepSeekJson: dependencies.callDeepSeekJson ?? callDeepSeekJson
  });

  const persistedDeck = await (dependencies.createDeckWithCards ?? createDeckWithCards)({
    userId: input.userId,
    title: deck.title,
    description: deck.description,
    cards: deck.cards
  });

  try {
    await (dependencies.enqueueGeneratedDeckImages ?? enqueueGeneratedDeckImages)(persistedDeck);
  } catch {
    // Image generation is intentionally best-effort for the text pipeline.
  }

  return persistedDeck;
}
