const MIN_EASE_FACTOR = 1.3;
export const PRISMA_INT_MAX = 2147483647;
const DAY_IN_MS = 24 * 60 * 60 * 1000;

export type SM2State = {
  repetitions: number;
  interval: number;
  easeFactor: number;
};

export type SM2Result = SM2State & {
  nextReviewDate: Date;
};

export type CalculateSM2Options = {
  now?: Date;
};

function assertValidState(state: SM2State) {
  if (!isPrismaInt(state.repetitions)) {
    throw new RangeError(
      `state.repetitions must be an integer between 0 and ${PRISMA_INT_MAX}`
    );
  }

  if (!isPrismaInt(state.interval)) {
    throw new RangeError(
      `state.interval must be an integer between 0 and ${PRISMA_INT_MAX}`
    );
  }

  if (!Number.isFinite(state.easeFactor) || state.easeFactor < MIN_EASE_FACTOR) {
    throw new RangeError("state.easeFactor must be a finite number at least 1.3");
  }
}

function isPrismaInt(value: number) {
  return Number.isInteger(value) && value >= 0 && value <= PRISMA_INT_MAX;
}

function assertPrismaInt(value: number, name: string) {
  if (!isPrismaInt(value)) {
    throw new RangeError(`${name} must be an integer between 0 and ${PRISMA_INT_MAX}`);
  }
}

function assertValidDate(value: Date, name: string) {
  if (!(value instanceof Date) || !Number.isFinite(value.getTime())) {
    throw new RangeError(`${name} must be a valid Date`);
  }
}

export function calculateSM2(
  state: SM2State,
  quality: number,
  options: CalculateSM2Options = {}
): SM2Result {
  assertValidState(state);

  if (!Number.isInteger(quality) || quality < 0 || quality > 5) {
    throw new RangeError("quality must be an integer between 0 and 5");
  }

  const nextEaseFactor = Math.max(
    MIN_EASE_FACTOR,
    state.easeFactor +
      (0.1 - (5 - quality) * (0.08 + (5 - quality) * 0.02))
  );

  let repetitions: number;
  let interval: number;

  if (quality < 3) {
    repetitions = 0;
    interval = 1;
  } else {
    repetitions = state.repetitions + 1;

    if (state.repetitions === 0) {
      interval = 1;
    } else if (state.repetitions === 1) {
      interval = 6;
    } else {
      interval = Math.round(state.interval * state.easeFactor);
    }
  }

  assertPrismaInt(repetitions, "repetitions");
  assertPrismaInt(interval, "interval");

  const now = options.now ?? new Date();
  assertValidDate(now, "options.now");
  const nextReviewTime = now.getTime() + interval * DAY_IN_MS;
  const nextReviewDate = new Date(nextReviewTime);

  if (!Number.isFinite(nextReviewTime) || !Number.isFinite(nextReviewDate.getTime())) {
    throw new RangeError("nextReviewDate must be valid");
  }

  return {
    repetitions,
    interval,
    easeFactor: nextEaseFactor,
    nextReviewDate
  };
}
