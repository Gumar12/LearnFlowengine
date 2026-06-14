import "server-only";

import type { Prisma } from "@prisma/client";
import { z } from "zod";

import { prisma } from "./prisma";
import {
  cardReviewSchema,
  generatedCardSchema,
  parseDeckWithCardsResponse,
  parseCardResponse
} from "../validation/cards";
import { createDeckWithCardsSchema, deckResponseSchema } from "../validation/decks";

type CreateDeckWithCardsInput = {
  userId: string;
  title: string;
  description: string;
  cards: unknown[];
};

const deckDashboardRecordSchema = deckResponseSchema
  .extend({
    _count: z
      .object({
        cards: z.number().int().nonnegative()
      })
      .strict()
  })
  .strict();

function parseDeckDashboardRecord(deck: unknown) {
  const parsed = deckDashboardRecordSchema.parse(deck);

  return {
    id: parsed.id,
    title: parsed.title,
    description: parsed.description,
    createdAt: parsed.createdAt,
    cardCount: parsed._count.cards
  };
}

export async function listDecksForUser(userId: string) {
  const decks = await prisma.deck.findMany({
    where: {
      userId
    },
    select: {
      id: true,
      title: true,
      description: true,
      userId: true,
      createdAt: true,
      _count: {
        select: {
          cards: true
        }
      }
    },
    orderBy: {
      createdAt: "desc"
    }
  });

  return decks.map(parseDeckDashboardRecord);
}

export async function getDeckForUser(deckId: string, userId: string) {
  const deck = await prisma.deck.findFirst({
    where: {
      id: deckId,
      userId
    },
    include: {
      cards: {
        orderBy: {
          createdAt: "asc"
        }
      }
    }
  });

  return deck ? parseDeckWithCardsResponse(deck) : null;
}

export async function createDeckWithCards(input: CreateDeckWithCardsInput) {
  const parsed = createDeckWithCardsSchema.safeParse({
    title: input.title,
    description: input.description,
    cards: input.cards
  });

  if (!parsed.success) {
    throw parsed.error;
  }

  const deck = await prisma.deck.create({
    data: {
      title: parsed.data.title,
      description: parsed.data.description,
      userId: input.userId,
      cards: {
        create: parsed.data.cards.map((card) => ({
          type: card.type,
          title: card.title,
          content: card.content as Prisma.InputJsonValue,
          imagePrompt: card.image_prompt
        }))
      }
    },
    include: {
      cards: true
    }
  });

  return parseDeckWithCardsResponse(deck);
}

export async function updateCardReview(
  cardId: string,
  userId: string,
  review: unknown
) {
  const parsed = cardReviewSchema.safeParse(review);

  if (!parsed.success) {
    throw parsed.error;
  }

  const scopedCardWhere = {
    id: cardId,
    deck: {
      userId
    }
  };

  const result = await prisma.card.updateMany({
    where: scopedCardWhere,
    data: parsed.data
  });

  if (result.count !== 1) {
    return null;
  }

  const updatedCard = await prisma.card.findFirst({
    where: scopedCardWhere
  });

  return updatedCard ? parseCardResponse(updatedCard) : null;
}

export function validateGeneratedCard(card: unknown) {
  return generatedCardSchema.safeParse(card);
}
