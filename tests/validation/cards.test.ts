import { describe, expect, it } from "vitest";

import {
  cardReviewSchema,
  cardImageUpdateSchema,
  parseCardResponse,
  fillBlanksContentSchema,
  flashcardContentSchema,
  generatedCardSchema,
  quizContentSchema,
  spotFlawContentSchema,
  terminalPuzzleContentSchema
} from "../../src/lib/validation/cards";
import { createDeckWithCardsSchema } from "../../src/lib/validation/decks";

const generatedCards = [
  {
    type: "FLASHCARD",
    title: "Flashcard 1",
    content: { question: "Question 1?", answer: "Answer 1" },
    image_prompt: "Image prompt 1"
  },
  {
    type: "FLASHCARD",
    title: "Flashcard 2",
    content: { question: "Question 2?", answer: "Answer 2" },
    image_prompt: "Image prompt 2"
  },
  {
    type: "FLASHCARD",
    title: "Flashcard 3",
    content: { question: "Question 3?", answer: "Answer 3" },
    image_prompt: "Image prompt 3"
  },
  {
    type: "QUIZ",
    title: "Quiz 1",
    content: {
      question: "Pick one",
      options: ["A", "B", "C", "D"],
      correctIndex: 0,
      explanation: "A is the correct option."
    },
    image_prompt: "Image prompt 4"
  },
  {
    type: "QUIZ",
    title: "Quiz 2",
    content: {
      question: "Pick two",
      options: ["A", "B", "C", "D"],
      correctIndex: 1,
      explanation: "B is the correct option."
    },
    image_prompt: "Image prompt 5"
  },
  {
    type: "QUIZ",
    title: "Quiz 3",
    content: {
      question: "Pick three",
      options: ["A", "B", "C", "D"],
      correctIndex: 2,
      explanation: "C is the correct option."
    },
    image_prompt: "Image prompt 6"
  },
  {
    type: "TERMINAL_PUZZLE",
    title: "Terminal 1",
    content: {
      instruction: "Print hello.",
      puzzleBlocks: ["echo", "hello"],
      acceptedCommands: ["echo hello"]
    },
    image_prompt: "Image prompt 7"
  },
  {
    type: "TERMINAL_PUZZLE",
    title: "Terminal 2",
    content: {
      instruction: "Print bye.",
      puzzleBlocks: ["echo", "bye"],
      acceptedCommands: ["echo bye"]
    },
    image_prompt: "Image prompt 8"
  },
  {
    type: "FILL_BLANKS",
    title: "Blank 1",
    content: {
      codeTemplate: "RUN [ 1 ]",
      answers: { "1": "npm install" },
      explanation: "Install dependencies before building."
    },
    image_prompt: "Image prompt 9"
  },
  {
    type: "SPOT_FLAW",
    title: "Flaw 1",
    content: {
      codeLines: ["const x = 1;", "x();"],
      flawedLineIndex: 1,
      vulnerabilityName: "Unsafe call",
      explanation: "A number is not callable."
    },
    image_prompt: "Image prompt 10"
  }
] satisfies unknown[];

describe("card content validation", () => {
  it("accepts FLASHCARD content with a question and answer", () => {
    const result = flashcardContentSchema.safeParse({
      question: "What does Prisma model?",
      answer: "Database-backed domain entities."
    });

    expect(result.success).toBe(true);
  });

  it("accepts canonical card content that can be rendered by UI props", () => {
    expect(
      quizContentSchema.safeParse({
        question: "Which Dockerfile line installs dependencies?",
        options: ["COPY . .", "RUN npm install", "EXPOSE 3000", "CMD npm start"],
        correctIndex: 1,
        explanation: "RUN executes the package installation during image build."
      }).success
    ).toBe(true);

    expect(
      fillBlanksContentSchema.safeParse({
        codeTemplate: "RUN [ 1 ]\nEXPOSE [ 2 ]",
        answers: { "1": "npm install", "2": "3000" },
        explanation: "The image installs dependencies, then documents the app port."
      }).success
    ).toBe(true);

    expect(
      terminalPuzzleContentSchema.safeParse({
        instruction: "Build the docker run command for Redis.",
        puzzleBlocks: ["docker run", "-d", "-p 6379:6379", "redis"],
        acceptedCommands: ["docker run -d -p 6379:6379 redis"]
      }).success
    ).toBe(true);

    expect(
      spotFlawContentSchema.safeParse({
        codeLines: ["const query = `SELECT * FROM users WHERE id = ${id}`;", "db.query(query);"],
        flawedLineIndex: 0,
        vulnerabilityName: "SQL Injection",
        explanation: "The query interpolates untrusted input instead of using parameters."
      }).success
    ).toBe(true);
  });

  it("requires QUIZ content to have options, explanation, and a valid correct index", () => {
    expect(
      quizContentSchema.safeParse({
        question: "Which index is valid?",
        options: ["0", "1", "2", "3"],
        correctIndex: 3,
        explanation: "Index 3 points at the fourth option."
      }).success
    ).toBe(true);

    expect(
      quizContentSchema.safeParse({
        question: "Too few options",
        options: ["0"],
        correctIndex: 0,
        explanation: "A quiz needs more than one option."
      }).success
    ).toBe(false);

    expect(
      quizContentSchema.safeParse({
        question: "Out of bounds",
        options: ["0", "1", "2", "3"],
        correctIndex: 4,
        explanation: "Index 4 is outside the options array."
      }).success
    ).toBe(false);

    expect(
      quizContentSchema.safeParse({
        question: "Missing explanation",
        options: ["0", "1", "2", "3"],
        correctIndex: 1
      }).success
    ).toBe(false);
  });

  it("rejects legacy or regex-based TERMINAL_PUZZLE content", () => {
    const snakeCaseMatcherKey = ["correct", "regex"].join("_");
    const camelCaseMatcherKey = `correct${"Regex"}`;

    for (const key of [snakeCaseMatcherKey, camelCaseMatcherKey]) {
      expect(
        terminalPuzzleContentSchema.safeParse({
          instruction: "Print hello.",
          puzzleBlocks: ["echo", "hello"],
          [key]: "^echo hello$"
        }).success
      ).toBe(false);
    }
  });

  it("rejects unsafe or overlarge TERMINAL_PUZZLE command content", () => {
    expect(
      terminalPuzzleContentSchema.safeParse({
        instruction: "No blocks.",
        puzzleBlocks: []
      }).success
    ).toBe(false);

    expect(
      terminalPuzzleContentSchema.safeParse({
        instruction: "Overlarge command.",
        puzzleBlocks: ["echo", "ready"],
        acceptedCommands: ["x".repeat(301)]
      }).success
    ).toBe(false);

    expect(
      terminalPuzzleContentSchema.safeParse({
        instruction: "Too many command variants.",
        puzzleBlocks: ["echo", "ready"],
        acceptedCommands: Array.from({ length: 11 }, (_, index) => `echo ${index}`)
      }).success
    ).toBe(false);
  });

  it("preserves internal whitespace in TERMINAL_PUZZLE accepted command variants", () => {
    const result = terminalPuzzleContentSchema.safeParse({
      instruction: "Print the string exactly.",
      puzzleBlocks: ["echo", '"a b"'],
      acceptedCommands: ['echo "a  b"']
    });

    expect(result.success).toBe(true);
    if (result.success) {
      expect(result.data.acceptedCommands).toEqual(['echo "a  b"']);
    }
  });

  it("requires FILL_BLANKS placeholders and answer keys to match exactly", () => {
    expect(
      fillBlanksContentSchema.safeParse({
        codeTemplate: "RUN [ 1 ]",
        answers: { "1": "npm install" },
        explanation: "Install dependencies before building."
      }).success
    ).toBe(true);

    expect(
      fillBlanksContentSchema.safeParse({
        prompt: "Prisma uses the ____ file.",
        answers: ["schema"]
      }).success
    ).toBe(false);

    expect(
      fillBlanksContentSchema.safeParse({
        codeTemplate: "RUN [ 1 ]\nEXPOSE [ 2 ]",
        answers: { "1": "npm install" },
        explanation: "Missing answer for placeholder 2."
      }).success
    ).toBe(false);

    expect(
      fillBlanksContentSchema.safeParse({
        codeTemplate: "RUN [ name ]",
        answers: { name: "npm install" },
        explanation: "Only numeric placeholders are supported."
      }).success
    ).toBe(false);

    expect(
      fillBlanksContentSchema.safeParse({
        codeTemplate: "RUN [ 1 ]\nEXPOSE [ 2",
        answers: { "1": "npm install" },
        explanation: "All bracket markers must use the placeholder DSL."
      }).success
    ).toBe(false);

    expect(
      fillBlanksContentSchema.safeParse({
        codeTemplate: Array.from({ length: 21 }, () => "[ 1 ]").join(" "),
        answers: { "1": "same placeholder repeated" },
        explanation: "Repeated placeholders still count toward the placeholder limit."
      }).success
    ).toBe(false);
  });

  it("requires SPOT_FLAW flawedLineIndex to be inside codeLines", () => {
    expect(
      spotFlawContentSchema.safeParse({
        codeLines: ["const x = 1;", "x();"],
        flawedLineIndex: 1,
        vulnerabilityName: "Unsafe call",
        explanation: "A number is not callable."
      }).success
    ).toBe(true);

    expect(
      spotFlawContentSchema.safeParse({
        codeLines: ["const x = 1;"],
        flawedLineIndex: 1,
        vulnerabilityName: "Out of range",
        explanation: "Out of range."
      }).success
    ).toBe(false);
  });
});

describe("card review validation", () => {
  it("rejects null, booleans, zero, and date-only strings for nextReviewDate", () => {
    const baseReview = {
      repetitions: 1,
      interval: 2,
      easeFactor: 2.5
    };

    for (const nextReviewDate of [null, true, false, 0, "2026-05-25"]) {
      expect(
        cardReviewSchema.safeParse({
          ...baseReview,
          nextReviewDate
        }).success
      ).toBe(false);
    }

    expect(
      cardReviewSchema.safeParse({
        ...baseReview,
        nextReviewDate: "2026-05-25T12:00:00.000Z"
      }).success
    ).toBe(true);

    expect(
      cardReviewSchema.safeParse({
        ...baseReview,
        nextReviewDate: new Date("2026-05-25T12:00:00.000Z")
      }).success
    ).toBe(true);
  });

  it("requires finite numeric review fields", () => {
    const validReview = {
      repetitions: 1,
      interval: 2,
      easeFactor: 2.5,
      nextReviewDate: new Date("2026-05-25T12:00:00.000Z")
    };

    for (const value of [Number.NaN, Number.POSITIVE_INFINITY, Number.NEGATIVE_INFINITY]) {
      expect(cardReviewSchema.safeParse({ ...validReview, repetitions: value }).success).toBe(false);
      expect(cardReviewSchema.safeParse({ ...validReview, interval: value }).success).toBe(false);
      expect(cardReviewSchema.safeParse({ ...validReview, easeFactor: value }).success).toBe(false);
    }

    expect(cardReviewSchema.safeParse({ ...validReview, repetitions: 2147483648 }).success).toBe(false);
    expect(cardReviewSchema.safeParse({ ...validReview, interval: 2147483648 }).success).toBe(false);
    expect(cardReviewSchema.safeParse({ ...validReview, easeFactor: 1.29 }).success).toBe(false);
  });
});

describe("card image update validation", () => {
  it("requires READY image updates to include an http or https imageUrl", () => {
    expect(
      cardImageUpdateSchema.safeParse({
        status: "READY",
        imageUrl: "https://example.com/image.png"
      }).success
    ).toBe(true);

    expect(
      cardImageUpdateSchema.safeParse({
        status: "READY"
      }).success
    ).toBe(false);

    expect(
      cardImageUpdateSchema.safeParse({
        status: "READY",
        imageUrl: "javascript:alert(1)"
      }).success
    ).toBe(false);
  });

  it("rejects imageUrl on non-READY updates and validates FAILED errors when provided", () => {
    expect(
      cardImageUpdateSchema.safeParse({
        status: "PENDING",
        imageUrl: "https://example.com/image.png"
      }).success
    ).toBe(false);

    expect(
      cardImageUpdateSchema.safeParse({
        status: "FAILED",
        imageError: "Image generation timed out."
      }).success
    ).toBe(true);

    expect(
      cardImageUpdateSchema.safeParse({
        status: "FAILED",
        imageError: "<script>alert(1)</script>"
      }).success
    ).toBe(false);
  });
});

describe("card response validation", () => {
  it("rejects persisted card content that does not match the card type", () => {
    const persistedCard = {
      id: "card-1",
      deckId: "deck-1",
      type: "QUIZ",
      title: "Mismatched card",
      content: { question: "Only a flashcard question", answer: "Only a flashcard answer" },
      imageUrl: null,
      imagePrompt: null,
      imageStatus: "PENDING",
      imageError: null,
      repetitions: 0,
      interval: 0,
      easeFactor: 2.5,
      nextReviewDate: new Date("2026-05-25T12:00:00.000Z"),
      createdAt: new Date("2026-05-25T12:00:00.000Z")
    };

    expect(() => parseCardResponse(persistedCard)).toThrow();
  });

  it("validates generated card content by discriminator type", () => {
    expect(
      generatedCardSchema.safeParse({
        type: "QUIZ",
        title: "Mismatched generated card",
        content: { question: "Only a flashcard question", answer: "Only a flashcard answer" },
        image_prompt: "Quiz illustration"
      }).success
    ).toBe(false);

    expect(
      generatedCardSchema.safeParse({
        type: "FLASHCARD",
        title: "Missing image prompt",
        content: { question: "Q?", answer: "A" }
      }).success
    ).toBe(false);
  });
});

describe("MVP deck persistence validation", () => {
  it("requires exactly 10 cards and at least three card types", () => {
    expect(
      createDeckWithCardsSchema.safeParse({
        title: "Valid MVP deck",
        description: "A valid generated deck.",
        cards: generatedCards
      }).success
    ).toBe(true);

    expect(
      createDeckWithCardsSchema.safeParse({
        title: "Too few",
        description: "Too few cards.",
        cards: generatedCards.slice(0, 9)
      }).success
    ).toBe(false);

    expect(
      createDeckWithCardsSchema.safeParse({
        title: "Too narrow",
        description: "Only one card type.",
        cards: generatedCards.slice(0, 10).map((_, index) => ({
          type: "FLASHCARD",
          title: `Flashcard ${index}`,
          content: { question: `Question ${index}?`, answer: `Answer ${index}` },
          image_prompt: `Image prompt ${index}`
        }))
      }).success
    ).toBe(false);
  });
});
