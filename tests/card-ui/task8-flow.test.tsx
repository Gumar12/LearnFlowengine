import React from "react";
import { render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, test, vi, beforeEach, afterEach } from "vitest";

import { CardRenderer } from "../../src/components/cards";
import { DeckDetail } from "../../src/components/decks/DeckDetail";
import { NewDeckFlow } from "../../src/components/decks/NewDeckFlow";
import { ReviewSession } from "../../src/components/review/ReviewSession";

type TestCard = React.ComponentProps<typeof CardRenderer>["card"];
type TestDeck = React.ComponentProps<typeof DeckDetail>["deck"];
type ReviewCard = React.ComponentProps<typeof ReviewSession>["cards"][number];

const baseCard = {
  id: "card-1",
  deckId: "deck-1",
  title: "Card title",
  imageUrl: null,
  imagePrompt: "diagram prompt",
  imageStatus: "PENDING" as const,
  imageError: null,
  repetitions: 0,
  interval: 0,
  easeFactor: 2.5,
  nextReviewDate: new Date("2026-01-01T00:00:00.000Z"),
  createdAt: new Date("2026-01-01T00:00:00.000Z")
};

function card(overrides: Partial<TestCard>): TestCard {
  return {
    ...baseCard,
    ...overrides
  } as TestCard;
}

function reviewCard(overrides: Partial<ReviewCard>): ReviewCard {
  return {
    ...card(overrides as Partial<TestCard>),
    deck: {
      id: "deck-1",
      title: "Docker deck",
      description: "DevOps practice",
      createdAt: new Date("2026-01-01T00:00:00.000Z")
    },
    ...overrides
  } as ReviewCard;
}

function deck(overrides: Partial<TestDeck> = {}): TestDeck {
  return {
    id: "deck-1",
    title: "Docker deck",
    description: "DevOps practice",
    userId: "user-1",
    createdAt: new Date("2026-01-01T00:00:00.000Z"),
    cards: [
      card({
        type: "FLASHCARD",
        content: {
          question: "What is cached?",
          answer: "Generated image state."
        }
      })
    ],
    ...overrides
  } as TestDeck;
}

function jsonResponse(body: unknown, ok = true) {
  return {
    ok,
    json: vi.fn().mockResolvedValue(body)
  };
}

describe("Task 8 flow UI", () => {
  beforeEach(() => {
    vi.restoreAllMocks();
  });

  afterEach(() => {
    vi.unstubAllGlobals();
  });

  test("CardRenderer maps flashcards to the flashcard component", async () => {
    const user = userEvent.setup();

    render(
      <CardRenderer
        card={card({
          type: "FLASHCARD",
          content: {
            question: "What does a multi-stage build reduce?",
            answer: "Final image size and attack surface."
          }
        })}
      />
    );

    expect(screen.getByText("Illustration pending")).toBeInTheDocument();
    await user.click(screen.getByRole("button", { name: "What does a multi-stage build reduce?" }));

    expect(screen.getByRole("button", { name: "Final image size and attack surface." })).toBeInTheDocument();
  });

  test("CardRenderer shows persisted image errors for failed image slots", () => {
    render(
      <CardRenderer
        card={card({
          type: "FLASHCARD",
          imageStatus: "FAILED",
          imageError: "Image provider rejected the prompt.",
          content: {
            question: "What failed?",
            answer: "The persisted image generation state."
          }
        })}
      />
    );

    expect(screen.getByTestId("image-slot")).toHaveTextContent("Image provider rejected the prompt.");
  });

  test("CardRenderer maps quiz content using correctIndex", async () => {
    const user = userEvent.setup();

    render(
      <CardRenderer
        card={card({
          type: "QUIZ",
          content: {
            question: "Which status fits malformed JSON?",
            options: ["401", "400", "500"],
            correctIndex: 1,
            explanation: "400 means the client sent invalid syntax."
          }
        })}
      />
    );

    await user.click(screen.getByRole("button", { name: "401" }));

    expect(screen.getByRole("button", { name: "400" })).toHaveAttribute("data-state", "correct");
    expect(screen.getByText("400 means the client sent invalid syntax.")).toBeInTheDocument();
  });

  test("CardRenderer maps terminal puzzles with acceptedCommands exact string matching and no regex", async () => {
    const user = userEvent.setup();
    const patternLikeCommand = "^docker run .* redis$";
    const regExpSpy = vi.spyOn(globalThis, "RegExp");

    try {
      render(
        <CardRenderer
          card={card({
            type: "TERMINAL_PUZZLE",
            content: {
              instruction: "Run Redis.",
              puzzleBlocks: ["docker run", "-p 6379:6379", "-d", "--name cache_redis", "redis"],
              acceptedCommands: ["docker run -p 6379:6379 -d --name cache_redis redis", patternLikeCommand]
            }
          })}
        />
      );

      await user.click(screen.getByRole("button", { name: "docker run" }));
      await user.click(screen.getByRole("button", { name: "-p 6379:6379" }));
      await user.click(screen.getByRole("button", { name: "-d" }));
      await user.click(screen.getByRole("button", { name: "--name cache_redis" }));
      await user.click(screen.getByRole("button", { name: "redis" }));
      await user.click(screen.getByRole("button", { name: "Check command" }));

      expect(screen.getByRole("status")).toHaveTextContent("Correct command");
      expect(regExpSpy.mock.calls.some(([pattern]) => pattern === patternLikeCommand)).toBe(false);
    } finally {
      regExpSpy.mockRestore();
    }
  });

  test("CardRenderer maps fill-in-the-blank content using codeTemplate", async () => {
    const user = userEvent.setup();

    render(
      <CardRenderer
        card={card({
          type: "FILL_BLANKS",
          content: {
            codeTemplate: "RUN [ 1 ]",
            answers: { "1": "npm install" },
            explanation: "Install dependencies before copying source."
          }
        })}
      />
    );

    await user.type(screen.getByLabelText("Blank 1"), "npm install");
    await user.click(screen.getByRole("button", { name: /check answers/i }));

    expect(screen.getByRole("status")).toHaveTextContent(/all blanks correct/i);
    expect(screen.getByText("Install dependencies before copying source.")).toBeInTheDocument();
  });

  test("CardRenderer maps spot-the-flaw content using codeLines and flawedLineIndex", async () => {
    const user = userEvent.setup();

    render(
      <CardRenderer
        card={card({
          type: "SPOT_FLAW",
          content: {
            codeLines: ["safe();", "danger();"],
            flawedLineIndex: 1,
            vulnerabilityName: "Unsafe call",
            explanation: "The dangerous call is not isolated."
          }
        })}
      />
    );

    await user.click(screen.getByRole("button", { name: /line 2/i }));

    expect(screen.getByRole("status")).toHaveTextContent("Unsafe call");
    expect(screen.getByText("The dangerous call is not isolated.")).toBeInTheDocument();
  });

  test("NewDeckFlow uploads a file, profiles it, generates a deck, and shows a deck link", async () => {
    const user = userEvent.setup();
    const rawEpubBytes = "PK\u0003\u0004raw epub archive bytes";
    const extractedSourceText = "Docker source notes extracted by the server";
    const profile = {
      topic: "Docker Foundations",
      level: "beginner",
      expert_prompt: "Teach Docker images and layers with practical examples."
    };
    const fetchMock = vi
      .fn()
      .mockResolvedValueOnce(
        jsonResponse({
          profile,
          source: {
            text: extractedSourceText,
            name: "docker.epub",
            extension: "epub"
          }
        })
      )
      .mockResolvedValueOnce(
        jsonResponse({
          deck: {
            id: "deck-generated",
            title: "Docker Foundations"
          }
        })
      );
    vi.stubGlobal("fetch", fetchMock);

    render(<NewDeckFlow />);

    const fileInput = screen.getByLabelText(/source file/i);
    expect(fileInput).toHaveAttribute(
      "accept",
      ".pdf,.txt,.epub,.json,.md,application/pdf,text/plain,application/epub+zip,application/json,text/markdown"
    );
    expect(screen.getByText(/PDF, TXT, EPUB, JSON, and MD files up to 20 MB/i)).toBeInTheDocument();

    await user.upload(fileInput, new File([rawEpubBytes], "docker.epub", { type: "application/epub+zip" }));
    await user.click(screen.getByRole("button", { name: /profile source/i }));

    expect(await screen.findByRole("heading", { name: "Docker Foundations" })).toBeInTheDocument();
    expect(screen.getByText("beginner")).toBeInTheDocument();
    expect(screen.getAllByText("Teach Docker images and layers with practical examples.")).toHaveLength(2);

    await user.click(screen.getByRole("button", { name: /generate deck/i }));

    expect(await screen.findByRole("link", { name: /open Docker Foundations/i })).toHaveAttribute("href", "/decks/deck-generated");
    expect(fetchMock).toHaveBeenNthCalledWith(1, "/api/decks/profile", expect.objectContaining({ method: "POST", body: expect.any(FormData) }));
    expect(fetchMock).toHaveBeenNthCalledWith(
      2,
      "/api/decks/generate",
      expect.objectContaining({
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: expect.any(String)
      })
    );
    expect(JSON.parse(fetchMock.mock.calls[1][1].body)).toEqual(
      {
        profile,
        source: extractedSourceText
      }
    );
    expect(JSON.parse(fetchMock.mock.calls[1][1].body).source).not.toBe(rawEpubBytes);
  });

  test("NewDeckFlow shows profile errors", async () => {
    const user = userEvent.setup();
    vi.stubGlobal("fetch", vi.fn().mockResolvedValueOnce(jsonResponse({ error: "Unsupported file" }, false)));

    render(<NewDeckFlow />);

    await user.upload(screen.getByLabelText(/source file/i), new File(["notes"], "docker.txt", { type: "text/plain" }));
    await user.click(screen.getByRole("button", { name: /profile source/i }));

    expect(await screen.findByRole("alert")).toHaveTextContent("Unsupported file");
  });

  test("DeckDetail queues deck image generation through the scoped route", async () => {
    const user = userEvent.setup();
    const fetchMock = vi.fn().mockResolvedValueOnce(jsonResponse({ queued: 1 }));
    vi.stubGlobal("fetch", fetchMock);

    render(<DeckDetail deck={deck()} />);

    await user.click(screen.getByRole("button", { name: /queue image generation/i }));

    await waitFor(() => expect(screen.getByRole("status")).toHaveTextContent("Queued 1 image job."));
    expect(fetchMock).toHaveBeenCalledWith("/api/decks/deck-1/images", { method: "POST" });
  });

  test("DeckDetail shows image queue route errors", async () => {
    const user = userEvent.setup();
    const fetchMock = vi.fn().mockResolvedValueOnce(jsonResponse({ error: { message: "Deck not found." } }, false));
    vi.stubGlobal("fetch", fetchMock);

    render(<DeckDetail deck={deck()} />);

    await user.click(screen.getByRole("button", { name: /queue image generation/i }));

    expect(await screen.findByRole("alert")).toHaveTextContent("Deck not found.");
  });

  test("ReviewSession does not fetch during card interactions and posts quality on rating", async () => {
    const user = userEvent.setup();
    const fetchMock = vi.fn().mockResolvedValue(jsonResponse({ card: { id: "card-1" } }));
    vi.stubGlobal("fetch", fetchMock);

    render(
      <ReviewSession
        cards={[
          reviewCard({
            id: "card-1",
            title: "Question card",
            type: "FLASHCARD",
            content: {
              question: "What is cached?",
              answer: "The generated image and review schedule."
            }
          }),
          reviewCard({
            id: "card-2",
            title: "Quiz card",
            type: "QUIZ",
            content: {
              question: "Pick 400.",
              options: ["400", "500"],
              correctIndex: 0,
              explanation: "400 is Bad Request."
            }
          })
        ]}
      />
    );

    await user.click(screen.getByRole("button", { name: "What is cached?" }));

    expect(fetchMock).not.toHaveBeenCalled();

    await user.click(screen.getByTestId("quality-4"));

    await waitFor(() => expect(screen.getByText("Quiz card")).toBeInTheDocument());
    expect(fetchMock).toHaveBeenCalledTimes(1);
    expect(fetchMock).toHaveBeenCalledWith(
      "/api/cards/card-1/review",
      expect.objectContaining({
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ quality: 4 })
      })
    );
  });
});
