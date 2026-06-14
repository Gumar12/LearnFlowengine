const LOW_EASE_FACTOR = 2.0;

type StudySelectionCard = {
  id: string;
  repetitions: number;
  interval: number;
  easeFactor: number;
  nextReviewDate: Date;
  createdAt: Date;
};

function startOfUtcDay(date: Date) {
  return Date.UTC(date.getUTCFullYear(), date.getUTCMonth(), date.getUTCDate());
}

function dueBucket(card: StudySelectionCard, now: Date) {
  const cardDay = startOfUtcDay(card.nextReviewDate);
  const today = startOfUtcDay(now);

  if (cardDay < today) {
    return 0;
  }

  if (cardDay === today) {
    return 1;
  }

  return 2;
}

function weaknessBucket(card: StudySelectionCard) {
  if (card.easeFactor <= LOW_EASE_FACTOR) {
    return 0;
  }

  // The current schema has no per-review mistake history. In SM-2, a failed
  // review resets repetitions to 0 while leaving a positive interval, so this
  // is the closest available MVP proxy for a recent mistake.
  if (card.repetitions === 0 && card.interval > 0) {
    return 1;
  }

  if (card.repetitions === 0 && card.interval === 0) {
    return 3;
  }

  return 2;
}

function compareNumbers(left: number, right: number) {
  return left < right ? -1 : left > right ? 1 : 0;
}

function compareCards(
  left: StudySelectionCard,
  right: StudySelectionCard,
  now: Date
) {
  return (
    compareNumbers(dueBucket(left, now), dueBucket(right, now)) ||
    compareNumbers(weaknessBucket(left), weaknessBucket(right)) ||
    compareNumbers(left.easeFactor, right.easeFactor) ||
    compareNumbers(left.nextReviewDate.getTime(), right.nextReviewDate.getTime()) ||
    compareNumbers(left.createdAt.getTime(), right.createdAt.getTime()) ||
    left.id.localeCompare(right.id)
  );
}

export function rankStudySessionCards<Card extends StudySelectionCard>(
  cards: readonly Card[],
  now: Date
) {
  return [...cards].sort((left, right) => compareCards(left, right, now));
}
