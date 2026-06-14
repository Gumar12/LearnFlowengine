import "server-only";

import type { ImageStatus } from "../../domain/cards";
import { enqueueImageJobs } from "../images/queue";

type GeneratedDeckImageQueueInput = {
  userId: string;
  cards: Array<{
    id: string;
    imagePrompt: string | null;
    imageStatus: ImageStatus;
  }>;
};

function isEligibleCard(card: GeneratedDeckImageQueueInput["cards"][number]) {
  return Boolean(card.imagePrompt) && (card.imageStatus === "PENDING" || card.imageStatus === "FAILED");
}

export async function enqueueGeneratedDeckImages(deck: GeneratedDeckImageQueueInput): Promise<void> {
  const cardIds = deck.cards.filter(isEligibleCard).map((card) => card.id);

  if (cardIds.length === 0) {
    return;
  }

  await enqueueImageJobs(cardIds, deck.userId);
}
