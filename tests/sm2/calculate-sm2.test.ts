import { describe, expect, it } from "vitest";

import { calculateSM2, type SM2State } from "../../src/lib/sm2";

const PRISMA_INT_MAX = 2147483647;
const now = new Date("2026-05-25T00:00:00.000Z");

const baseState: SM2State = {
  repetitions: 0,
  interval: 0,
  easeFactor: 2.5
};

describe("calculateSM2", () => {
  it.each([0, 1, 2])(
    "resets repetitions to 0 and interval to 1 when quality is %i",
    (quality) => {
      const result = calculateSM2(
        { repetitions: 4, interval: 12, easeFactor: 2.1 },
        quality,
        { now }
      );

      expect(result.repetitions).toBe(0);
      expect(result.interval).toBe(1);
      expect(result.nextReviewDate).toEqual(new Date("2026-05-26T00:00:00.000Z"));
    }
  );

  it("sets interval to 1 for the first successful review", () => {
    const result = calculateSM2(baseState, 3, { now });

    expect(result.repetitions).toBe(1);
    expect(result.interval).toBe(1);
    expect(result.nextReviewDate).toEqual(new Date("2026-05-26T00:00:00.000Z"));
  });

  it("sets interval to 6 for the second successful review", () => {
    const result = calculateSM2(
      { repetitions: 1, interval: 1, easeFactor: 2.5 },
      4,
      { now }
    );

    expect(result.repetitions).toBe(2);
    expect(result.interval).toBe(6);
    expect(result.nextReviewDate).toEqual(new Date("2026-05-31T00:00:00.000Z"));
  });

  it("rounds interval times ease factor for the third successful review", () => {
    const result = calculateSM2(
      { repetitions: 2, interval: 6, easeFactor: 2.5 },
      5,
      { now }
    );

    expect(result.repetitions).toBe(3);
    expect(result.interval).toBe(15);
    expect(result.nextReviewDate).toEqual(new Date("2026-06-09T00:00:00.000Z"));
  });

  it("does not let the ease factor fall below 1.3", () => {
    const result = calculateSM2(
      { repetitions: 7, interval: 30, easeFactor: 1.31 },
      0,
      { now }
    );

    expect(result.easeFactor).toBe(1.3);
  });

  it.each([
    [3, 2.36],
    [4, 2.5],
    [5, 2.6]
  ])("applies the ease factor formula for quality %i", (quality, easeFactor) => {
    const result = calculateSM2(baseState, quality, { now });

    expect(result.easeFactor).toBeCloseTo(easeFactor, 10);
  });

  it.each([-1, 6])("rejects invalid quality %i", (quality) => {
    expect(() => calculateSM2(baseState, quality, { now })).toThrow(RangeError);
  });

  it.each([
    ["negative repetitions", { repetitions: -1, interval: 0, easeFactor: 2.5 }],
    ["fractional repetitions", { repetitions: 1.5, interval: 0, easeFactor: 2.5 }],
    ["non-finite repetitions", { repetitions: Infinity, interval: 0, easeFactor: 2.5 }],
    [
      "repetitions above Prisma Int max",
      { repetitions: PRISMA_INT_MAX + 1, interval: 0, easeFactor: 2.5 }
    ],
    ["negative interval", { repetitions: 0, interval: -1, easeFactor: 2.5 }],
    ["fractional interval", { repetitions: 0, interval: 1.5, easeFactor: 2.5 }],
    ["non-finite interval", { repetitions: 0, interval: Infinity, easeFactor: 2.5 }],
    [
      "interval above Prisma Int max",
      { repetitions: 0, interval: PRISMA_INT_MAX + 1, easeFactor: 2.5 }
    ],
    ["ease factor below minimum", { repetitions: 0, interval: 0, easeFactor: 1.29 }],
    ["NaN ease factor", { repetitions: 0, interval: 0, easeFactor: Number.NaN }],
    ["non-finite ease factor", { repetitions: 0, interval: 0, easeFactor: Infinity }]
  ])("rejects invalid SM2 state: %s", (_name, state) => {
    expect(() => calculateSM2(state, 5, { now })).toThrow(RangeError);
  });

  it("rejects computed repetitions above Prisma Int max", () => {
    expect(() =>
      calculateSM2(
        { repetitions: PRISMA_INT_MAX, interval: 1, easeFactor: 2.5 },
        5,
        { now }
      )
    ).toThrow(RangeError);
  });

  it("rejects computed interval above Prisma Int max", () => {
    expect(() =>
      calculateSM2(
        { repetitions: 2, interval: PRISMA_INT_MAX, easeFactor: 1.3 },
        5,
        { now }
      )
    ).toThrow(/interval/);
  });

  it("allows Prisma Int boundary inputs when computed output stays in range", () => {
    const result = calculateSM2(
      { repetitions: PRISMA_INT_MAX, interval: PRISMA_INT_MAX, easeFactor: 2.5 },
      2,
      { now }
    );

    expect(result.repetitions).toBe(0);
    expect(result.interval).toBe(1);
    expect(result.nextReviewDate).toEqual(new Date("2026-05-26T00:00:00.000Z"));
  });

  it("rejects invalid injected dates", () => {
    expect(() =>
      calculateSM2(baseState, 5, { now: new Date("not a date") })
    ).toThrow(RangeError);
  });

  it("rejects an invalid next review date", () => {
    expect(() =>
      calculateSM2(
        { repetitions: 2, interval: Number.MAX_SAFE_INTEGER, easeFactor: 2.5 },
        5,
        { now: new Date(8.64e15) }
      )
    ).toThrow(RangeError);
  });

  it("does not mutate the input state", () => {
    const input: SM2State = {
      repetitions: 2,
      interval: 6,
      easeFactor: 2.5
    };

    calculateSM2(input, 5, { now });

    expect(input).toEqual({
      repetitions: 2,
      interval: 6,
      easeFactor: 2.5
    });
  });
});
