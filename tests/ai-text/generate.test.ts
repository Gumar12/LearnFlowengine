import { beforeEach, describe, expect, it, vi } from "vitest";

vi.mock("server-only", () => ({}));

import {
  AIInvalidJsonError,
  generateDeckForUser,
  generatedDeckOutputSchema,
  learningProfileSchema
} from "../../src/lib/ai/text/generate";
import { DeepSeekInvalidJsonError } from "../../src/lib/ai/text/deepseek";

const profile = {
  topic: "Docker deployment",
  level: "intermediate" as const,
  expert_prompt: "Teach backend engineers Docker deployment with practical build and runtime examples."
};

const validCards = [
  {
    type: "FLASHCARD",
    title: "Layer cache",
    content: { question: "What does Docker layer caching speed up?", answer: "Repeated image builds." },
    image_prompt: "A diagram of Docker layer reuse."
  },
  {
    type: "FLASHCARD",
    title: "Base image",
    content: { question: "Why pin base image versions?", answer: "To make builds reproducible." },
    image_prompt: "A pinned base image tag next to an unpinned latest tag."
  },
  {
    type: "FLASHCARD",
    title: "Context",
    content: { question: "What is Docker build context?", answer: "Files sent to the Docker daemon." },
    image_prompt: "A folder tree flowing into the Docker build context."
  },
  {
    type: "QUIZ",
    title: "Copy order",
    content: {
      question: "Which Dockerfile pattern improves dependency cache reuse?",
      options: ["COPY package.json first", "COPY . first", "Use latest tags", "Disable cache"],
      correctIndex: 0,
      explanation: "Copying manifests before source lets dependency layers be reused."
    },
    image_prompt: "A Dockerfile copy order cache diagram."
  },
  {
    type: "QUIZ",
    title: "Compose",
    content: {
      question: "What does docker compose up start?",
      options: ["Services in a Compose file", "Only one image", "A registry", "A volume backup"],
      correctIndex: 0,
      explanation: "Compose coordinates all configured services."
    },
    image_prompt: "Compose services starting together from a yaml file."
  },
  {
    type: "QUIZ",
    title: "Ports",
    content: {
      question: "What does -p 8080:80 mean?",
      options: ["Host 8080 maps to container 80", "Container 8080 maps to host 80", "Expose only", "No network"],
      correctIndex: 0,
      explanation: "The left side is the host port and the right side is the container port."
    },
    image_prompt: "Host port 8080 mapped to container port 80."
  },
  {
    type: "TERMINAL_PUZZLE",
    title: "Run nginx",
    content: {
      instruction: "Start nginx detached on host port 8080.",
      puzzleBlocks: ["docker run", "-d", "-p 8080:80", "nginx"],
      acceptedCommands: ["docker run -d -p 8080:80 nginx"]
    },
    image_prompt: "Terminal command blocks assembled into docker run."
  },
  {
    type: "TERMINAL_PUZZLE",
    title: "List containers",
    content: {
      instruction: "List running containers.",
      puzzleBlocks: ["docker", "ps"],
      acceptedCommands: ["docker ps"]
    },
    image_prompt: "A terminal listing running containers."
  },
  {
    type: "FILL_BLANKS",
    title: "Dockerfile blanks",
    content: {
      codeTemplate: "FROM node:22\nRUN [ 1 ]\nCMD [ 2 ]",
      answers: { "1": "npm ci", "2": "npm start" },
      explanation: "Install dependencies before setting the startup command."
    },
    image_prompt: "Dockerfile blanks being filled with install and start commands."
  },
  {
    type: "SPOT_FLAW",
    title: "Latest tag flaw",
    content: {
      codeLines: ["FROM node:latest", "COPY . .", "CMD npm start"],
      flawedLineIndex: 0,
      vulnerabilityName: "Unpinned base image",
      explanation: "The latest tag can change unexpectedly and break reproducibility."
    },
    image_prompt: "A highlighted Dockerfile latest tag flaw."
  }
] as const;

const validDeck = {
  title: "Docker Deployment Fundamentals",
  description: "A practical deck for container build and runtime workflows.",
  cards: validCards
};

describe("AI generated deck validation", () => {
  it("accepts strict profile and generated deck contracts", () => {
    expect(learningProfileSchema.safeParse(profile).success).toBe(true);
    expect(generatedDeckOutputSchema.safeParse(validDeck).success).toBe(true);
  });

  it("rejects extra fields, wrong card content, regex answer contracts, wrong counts, and too few card types", () => {
    expect(generatedDeckOutputSchema.safeParse({ ...validDeck, extra: true }).success).toBe(false);

    expect(
      generatedDeckOutputSchema.safeParse({
        ...validDeck,
        cards: validDeck.cards.map((card, index) =>
          index === 0 ? { ...card, type: "QUIZ", content: { question: "Only flashcard", answer: "Wrong" } } : card
        )
      }).success
    ).toBe(false);

    const legacyAnswerMatcherKeys = [["correct", "regex"].join("_"), `correct${"Regex"}`];

    for (const key of legacyAnswerMatcherKeys) {
      expect(
        generatedDeckOutputSchema.safeParse({
          ...validDeck,
          cards: validDeck.cards.map((card, index) =>
            index === 6
              ? {
                  ...card,
                  content: {
                    instruction: "Print hello.",
                    puzzleBlocks: ["echo", "hello"],
                    [key]: "^echo hello$"
                  }
                }
              : card
          )
        }).success
      ).toBe(false);
    }

    expect(generatedDeckOutputSchema.safeParse({ ...validDeck, cards: validDeck.cards.slice(0, 9) }).success).toBe(false);
    expect(generatedDeckOutputSchema.safeParse({ ...validDeck, cards: [...validDeck.cards, validDeck.cards[0]] }).success).toBe(false);

    expect(
      generatedDeckOutputSchema.safeParse({
        ...validDeck,
        cards: validDeck.cards.map((_, index) => ({
          type: "FLASHCARD",
          title: `Flashcard ${index}`,
          content: { question: `Q${index}?`, answer: `A${index}` },
          image_prompt: `Flashcard image ${index}`
        }))
      }).success
    ).toBe(false);
  });
});

describe("generateDeckForUser", () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it("retries malformed and schema-invalid AI output, then persists the valid deck once", async () => {
    const callDeepSeekJson = vi
      .fn()
      .mockRejectedValueOnce(new DeepSeekInvalidJsonError("invalid json"))
      .mockResolvedValueOnce({ ...validDeck, cards: validDeck.cards.slice(0, 9) })
      .mockResolvedValueOnce(validDeck);
    const createDeckWithCards = vi.fn().mockResolvedValue({ id: "deck-1", ...validDeck });
    const enqueueGeneratedDeckImages = vi.fn().mockResolvedValue(undefined);

    const result = await generateDeckForUser(
      {
        userId: "user-1",
        profile,
        source: "Docker source text"
      },
      {
        callDeepSeekJson,
        createDeckWithCards,
        enqueueGeneratedDeckImages
      }
    );

    expect(result).toMatchObject({ id: "deck-1", title: validDeck.title });
    expect(callDeepSeekJson).toHaveBeenCalledTimes(3);
    expect(createDeckWithCards).toHaveBeenCalledTimes(1);
    expect(createDeckWithCards).toHaveBeenCalledWith({
      userId: "user-1",
      title: validDeck.title,
      description: validDeck.description,
      cards: validDeck.cards
    });
    expect(enqueueGeneratedDeckImages).toHaveBeenCalledTimes(1);
  });

  it("fails with AI_INVALID_JSON after three invalid attempts and never writes to the DB", async () => {
    const callDeepSeekJson = vi.fn().mockResolvedValue({ ...validDeck, cards: validDeck.cards.slice(0, 9) });
    const createDeckWithCards = vi.fn();

    await expect(
      generateDeckForUser(
        {
          userId: "user-1",
          profile,
          source: "Docker source text"
        },
        {
          callDeepSeekJson,
          createDeckWithCards,
          enqueueGeneratedDeckImages: vi.fn()
        }
      )
    ).rejects.toBeInstanceOf(AIInvalidJsonError);

    expect(callDeepSeekJson).toHaveBeenCalledTimes(3);
    expect(createDeckWithCards).not.toHaveBeenCalled();
  });

  it("returns the persisted deck when best-effort image enqueue fails", async () => {
    const callDeepSeekJson = vi.fn().mockResolvedValue(validDeck);
    const persistedDeck = { id: "deck-1", userId: "user-1", ...validDeck };
    const createDeckWithCards = vi.fn().mockResolvedValue(persistedDeck);
    const enqueueGeneratedDeckImages = vi.fn().mockRejectedValue(new Error("queue unavailable"));

    await expect(
      generateDeckForUser(
        {
          userId: "user-1",
          profile,
          source: "Docker source text"
        },
        {
          callDeepSeekJson,
          createDeckWithCards,
          enqueueGeneratedDeckImages
        }
      )
    ).resolves.toBe(persistedDeck);

    expect(enqueueGeneratedDeckImages).toHaveBeenCalledWith(persistedDeck);
  });
});
