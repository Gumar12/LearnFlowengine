import { beforeEach, describe, expect, it, vi } from "vitest";

const profile = {
  topic: "Docker deployment",
  level: "intermediate",
  expert_prompt: "Teach backend engineers Docker deployment with practical build and runtime examples."
};

const cards = [
  { type: "FLASHCARD", title: "F1", content: { question: "Q1?", answer: "A1" }, image_prompt: "Diagram 1" },
  { type: "FLASHCARD", title: "F2", content: { question: "Q2?", answer: "A2" }, image_prompt: "Diagram 2" },
  { type: "FLASHCARD", title: "F3", content: { question: "Q3?", answer: "A3" }, image_prompt: "Diagram 3" },
  {
    type: "QUIZ",
    title: "Q1",
    content: { question: "Pick", options: ["A", "B"], correctIndex: 0, explanation: "A" },
    image_prompt: "Quiz diagram 1"
  },
  {
    type: "QUIZ",
    title: "Q2",
    content: { question: "Pick", options: ["A", "B"], correctIndex: 1, explanation: "B" },
    image_prompt: "Quiz diagram 2"
  },
  {
    type: "QUIZ",
    title: "Q3",
    content: { question: "Pick", options: ["A", "B"], correctIndex: 0, explanation: "A" },
    image_prompt: "Quiz diagram 3"
  },
  {
    type: "TERMINAL_PUZZLE",
    title: "T1",
    content: { instruction: "Print ok.", puzzleBlocks: ["echo", "ok"], acceptedCommands: ["echo ok"] },
    image_prompt: "Terminal ok command"
  },
  {
    type: "TERMINAL_PUZZLE",
    title: "T2",
    content: { instruction: "Print no.", puzzleBlocks: ["echo", "no"], acceptedCommands: ["echo no"] },
    image_prompt: "Terminal no command"
  },
  {
    type: "FILL_BLANKS",
    title: "B1",
    content: { codeTemplate: "RUN [ 1 ]", answers: { "1": "npm ci" }, explanation: "Install." },
    image_prompt: "Dockerfile blank"
  },
  {
    type: "SPOT_FLAW",
    title: "S1",
    content: {
      codeLines: ["FROM node:latest"],
      flawedLineIndex: 0,
      vulnerabilityName: "Mutable tag",
      explanation: "Pin the image."
    },
    image_prompt: "Mutable tag flaw"
  }
] as const;

const deck = {
  title: "Docker Deployment Fundamentals",
  description: "A practical deck for container build and runtime workflows.",
  cards
};

function jsonRequest(body: unknown) {
  return new Request("http://localhost/api/decks/generate", {
    method: "POST",
    headers: { "content-type": "application/json" },
    body: JSON.stringify(body)
  });
}

function oversizedLengthRequest() {
  return new Request("http://localhost/api/decks/generate", {
    method: "POST",
    headers: { "content-type": "application/json", "content-length": "999999" },
    body: "{"
  });
}

function unknownLengthOversizedRequest() {
  return new Request("http://localhost/api/decks/generate", {
    method: "POST",
    headers: { "content-type": "application/json" },
    body: JSON.stringify({
      profile,
      source: "x".repeat(70 * 1024)
    })
  });
}

function formRequest(content: string) {
  const formData = new FormData();
  formData.append("file", new File([content], "notes.txt", { type: "text/plain" }));

  return new Request("http://localhost/api/decks/profile", {
    method: "POST",
    headers: { "content-length": "1024" },
    body: formData
  });
}

function formRequestWithoutLength(content: string) {
  const formData = new FormData();
  formData.append("file", new File([content], "notes.txt", { type: "text/plain" }));

  return new Request("http://localhost/api/decks/profile", {
    method: "POST",
    body: formData
  });
}

async function bodyOf(response: Response) {
  return response.json() as Promise<{ error?: { code: string }; [key: string]: unknown }>;
}

describe("text AI routes", () => {
  beforeEach(() => {
    vi.resetModules();
    vi.clearAllMocks();
  });

  it("profile route requires auth, validates uploads, and sends only the first 5000 characters to DeepSeek", async () => {
    const requireCurrentUser = vi.fn().mockResolvedValue({ id: "user-1", email: "a@example.com" });
    const callDeepSeekJson = vi.fn().mockResolvedValue(profile);

    vi.doMock("server-only", () => ({}));
    vi.doMock("../../src/lib/auth/session", () => ({ requireCurrentUser }));
    vi.doMock("../../src/lib/ai/text/deepseek", async () => {
      const actual = await vi.importActual<typeof import("../../src/lib/ai/text/deepseek")>(
        "../../src/lib/ai/text/deepseek"
      );
      return { ...actual, callDeepSeekJson };
    });

    const { POST } = await import("../../src/app/api/decks/profile/route");
    const response = await POST(formRequest(`${"a".repeat(5000)}TAIL`));
    const body = await bodyOf(response);

    expect(response.status).toBe(200);
    expect(body.profile).toEqual(profile);
    expect(body.source).toEqual({
      text: `${"a".repeat(5000)}TAIL`,
      name: "notes.txt",
      extension: "txt"
    });
    expect(callDeepSeekJson).toHaveBeenCalledTimes(1);
    expect(JSON.stringify(callDeepSeekJson.mock.calls[0][0])).toContain("a".repeat(5000));
    expect(JSON.stringify(callDeepSeekJson.mock.calls[0][0])).not.toContain("TAIL");
  });

  it("profile route rejects missing content-length before parsing multipart form data", async () => {
    vi.doMock("server-only", () => ({}));
    vi.doMock("../../src/lib/auth/session", () => ({
      requireCurrentUser: vi.fn().mockResolvedValue({ id: "user-1", email: "a@example.com" })
    }));

    const { POST } = await import("../../src/app/api/decks/profile/route");

    const response = await POST(formRequestWithoutLength("notes"));

    expect(response.status).toBe(411);
    await expect(bodyOf(response)).resolves.toMatchObject({ error: { code: "CONTENT_LENGTH_REQUIRED" } });
  });

  it("profile route maps missing file to a stable error code when content-length is known", async () => {
    vi.doMock("server-only", () => ({}));
    vi.doMock("../../src/lib/auth/session", () => ({
      requireCurrentUser: vi.fn().mockResolvedValue({ id: "user-1", email: "a@example.com" })
    }));

    const { POST } = await import("../../src/app/api/decks/profile/route");

    const missing = await POST(
      new Request("http://localhost/api/decks/profile", {
        method: "POST",
        headers: { "content-length": "1" },
        body: new FormData()
      })
    );
    expect(missing.status).toBe(400);
    await expect(bodyOf(missing)).resolves.toMatchObject({ error: { code: "FILE_REQUIRED" } });
  });

  it("generate route retries at most three AI attempts and persists only validated output", async () => {
    const requireCurrentUser = vi.fn().mockResolvedValue({ id: "user-1", email: "a@example.com" });
    const callDeepSeekJson = vi
      .fn()
      .mockResolvedValueOnce({ ...deck, cards: deck.cards.slice(0, 9) })
      .mockResolvedValueOnce({ ...deck, cards: deck.cards.slice(0, 9) })
      .mockResolvedValueOnce(deck);
    const createDeckWithCards = vi.fn().mockResolvedValue({ id: "deck-1", userId: "user-1", ...deck });
    const enqueueGeneratedDeckImages = vi.fn().mockResolvedValue(undefined);

    vi.doMock("server-only", () => ({}));
    vi.doMock("../../src/lib/auth/session", () => ({ requireCurrentUser }));
    vi.doMock("../../src/lib/ai/text/deepseek", async () => {
      const actual = await vi.importActual<typeof import("../../src/lib/ai/text/deepseek")>(
        "../../src/lib/ai/text/deepseek"
      );
      return { ...actual, callDeepSeekJson };
    });
    vi.doMock("../../src/lib/db/decks", () => ({ createDeckWithCards }));
    vi.doMock("../../src/lib/ai/text/image-queue", () => ({ enqueueGeneratedDeckImages }));

    const { POST } = await import("../../src/app/api/decks/generate/route");
    const response = await POST(jsonRequest({ profile, source: "Docker source text" }));
    const body = await bodyOf(response);

    expect(response.status).toBe(200);
    expect(body.deck).toMatchObject({ id: "deck-1", title: deck.title });
    expect(callDeepSeekJson).toHaveBeenCalledTimes(3);
    expect(createDeckWithCards).toHaveBeenCalledTimes(1);
  });

  it("generate route returns AI_INVALID_JSON after invalid retries and never writes to the DB", async () => {
    const callDeepSeekJson = vi.fn().mockResolvedValue({ ...deck, cards: deck.cards.slice(0, 9) });
    const createDeckWithCards = vi.fn();

    vi.doMock("server-only", () => ({}));
    vi.doMock("../../src/lib/auth/session", () => ({
      requireCurrentUser: vi.fn().mockResolvedValue({ id: "user-1", email: "a@example.com" })
    }));
    vi.doMock("../../src/lib/ai/text/deepseek", async () => {
      const actual = await vi.importActual<typeof import("../../src/lib/ai/text/deepseek")>(
        "../../src/lib/ai/text/deepseek"
      );
      return { ...actual, callDeepSeekJson };
    });
    vi.doMock("../../src/lib/db/decks", () => ({ createDeckWithCards }));
    vi.doMock("../../src/lib/ai/text/image-queue", () => ({ enqueueGeneratedDeckImages: vi.fn() }));

    const { POST } = await import("../../src/app/api/decks/generate/route");
    const response = await POST(jsonRequest({ profile, source: "Docker source text" }));

    expect(response.status).toBe(502);
    await expect(bodyOf(response)).resolves.toMatchObject({ error: { code: "AI_INVALID_JSON" } });
    expect(callDeepSeekJson).toHaveBeenCalledTimes(3);
    expect(createDeckWithCards).not.toHaveBeenCalled();
  });

  it("generate route rejects oversized content-length before reading JSON", async () => {
    const callDeepSeekJson = vi.fn();

    vi.doMock("server-only", () => ({}));
    vi.doMock("../../src/lib/auth/session", () => ({
      requireCurrentUser: vi.fn().mockResolvedValue({ id: "user-1", email: "a@example.com" })
    }));
    vi.doMock("../../src/lib/ai/text/deepseek", async () => {
      const actual = await vi.importActual<typeof import("../../src/lib/ai/text/deepseek")>(
        "../../src/lib/ai/text/deepseek"
      );
      return { ...actual, callDeepSeekJson };
    });

    const { POST } = await import("../../src/app/api/decks/generate/route");
    const response = await POST(oversizedLengthRequest());

    expect(response.status).toBe(413);
    await expect(bodyOf(response)).resolves.toMatchObject({ error: { code: "REQUEST_TOO_LARGE" } });
    expect(callDeepSeekJson).not.toHaveBeenCalled();
  });

  it("generate route rejects oversized unknown-length bodies by actual bytes before provider calls", async () => {
    const callDeepSeekJson = vi.fn();

    vi.doMock("server-only", () => ({}));
    vi.doMock("../../src/lib/auth/session", () => ({
      requireCurrentUser: vi.fn().mockResolvedValue({ id: "user-1", email: "a@example.com" })
    }));
    vi.doMock("../../src/lib/ai/text/deepseek", async () => {
      const actual = await vi.importActual<typeof import("../../src/lib/ai/text/deepseek")>(
        "../../src/lib/ai/text/deepseek"
      );
      return { ...actual, callDeepSeekJson };
    });

    const { POST } = await import("../../src/app/api/decks/generate/route");
    const response = await POST(unknownLengthOversizedRequest());

    expect(response.status).toBe(413);
    await expect(bodyOf(response)).resolves.toMatchObject({ error: { code: "REQUEST_TOO_LARGE" } });
    expect(callDeepSeekJson).not.toHaveBeenCalled();
  });

  it("generate route rejects oversized prompt fields before provider calls", async () => {
    const callDeepSeekJson = vi.fn();

    vi.doMock("server-only", () => ({}));
    vi.doMock("../../src/lib/auth/session", () => ({
      requireCurrentUser: vi.fn().mockResolvedValue({ id: "user-1", email: "a@example.com" })
    }));
    vi.doMock("../../src/lib/ai/text/deepseek", async () => {
      const actual = await vi.importActual<typeof import("../../src/lib/ai/text/deepseek")>(
        "../../src/lib/ai/text/deepseek"
      );
      return { ...actual, callDeepSeekJson };
    });

    const { POST } = await import("../../src/app/api/decks/generate/route");
    const response = await POST(
      jsonRequest({
        profile: {
          ...profile,
          expert_prompt: "a".repeat(5001)
        },
        source: "Docker"
      })
    );

    expect(response.status).toBe(400);
    await expect(bodyOf(response)).resolves.toMatchObject({ error: { code: "INVALID_REQUEST" } });
    expect(callDeepSeekJson).not.toHaveBeenCalled();
  });
});
