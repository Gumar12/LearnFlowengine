import "server-only";

import type { ImageStatus } from "@prisma/client";
import { z } from "zod";

import { prisma } from "./prisma";
import { cardImageUpdateSchema, parseCardResponse } from "../validation/cards";
import { deckResponseSchema } from "../validation/decks";
import { rankStudySessionCards } from "../study/session-selection";

const cardWithDeckRecordSchema = z
  .object({
    deck: deckResponseSchema
  })
  .passthrough();

function parseDueReviewCardRecord(card: unknown) {
  const parsed = cardWithDeckRecordSchema.parse(card);
  const { deck, ...cardWithoutDeck } = parsed;
  const parsedCard = parseCardResponse(cardWithoutDeck);

  return {
    ...parsedCard,
    deck: {
      id: deck.id,
      title: deck.title,
      description: deck.description,
      createdAt: deck.createdAt
    }
  };
}

export async function listDueReviewCardsForUser(userId: string, now: Date) {
  const cards = await prisma.card.findMany({
    where: {
      nextReviewDate: {
        lte: now
      },
      deck: {
        userId
      }
    },
    include: {
      deck: true
    },
    orderBy: {
      nextReviewDate: "asc"
    }
  });

  return rankStudySessionCards(cards.map(parseDueReviewCardRecord), now);
}

export async function getCardForUser(cardId: string, userId: string) {
  const card = await prisma.card.findFirst({
    where: {
      id: cardId,
      deck: {
        userId
      }
    }
  });

  return card ? parseCardResponse(card) : null;
}

export async function setCardImageStatus(
  cardId: string,
  userId: string,
  status: ImageStatus,
  options: {
    imageUrl?: string | null;
    imageError?: string | null;
  } = {}
) {
  const parsedUpdate = cardImageUpdateSchema.safeParse({
    status,
    ...options
  });

  if (!parsedUpdate.success) {
    throw parsedUpdate.error;
  }

  const card = await prisma.card.findFirst({
    where: {
      id: cardId,
      deck: {
        userId
      }
    },
    select: {
      id: true
    }
  });

  if (!card) {
    return null;
  }

  const updatedCard = await prisma.card.update({
    where: {
      id: card.id
    },
    data: {
      imageStatus: parsedUpdate.data.status,
      imageUrl: parsedUpdate.data.status === "READY" ? parsedUpdate.data.imageUrl : null,
      imageError: parsedUpdate.data.imageError ?? null
    }
  });

  return parseCardResponse(updatedCard);
}
