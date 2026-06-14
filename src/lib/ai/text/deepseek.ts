import "server-only";

export type DeepSeekJsonPrompt = {
  system: string;
  user: string;
  temperature?: number;
  maxTokens?: number;
};

export class DeepSeekNotConfiguredError extends Error {
  readonly code = "AI_NOT_CONFIGURED";

  constructor(message = "DEEPSEEK_API_KEY is not configured.") {
    super(message);
    this.name = "DeepSeekNotConfiguredError";
  }
}

export class DeepSeekProviderError extends Error {
  readonly code = "AI_PROVIDER_ERROR";

  constructor(message = "DeepSeek provider request failed.") {
    super(message);
    this.name = "DeepSeekProviderError";
  }
}

export class DeepSeekInvalidJsonError extends Error {
  readonly code = "AI_INVALID_JSON";

  constructor(message = "DeepSeek returned invalid JSON.") {
    super(message);
    this.name = "DeepSeekInvalidJsonError";
  }
}

function getApiKey() {
  const apiKey = process.env.DEEPSEEK_API_KEY?.trim();

  if (!apiKey) {
    throw new DeepSeekNotConfiguredError();
  }

  return apiKey;
}

function parseProviderContent(content: string): unknown {
  try {
    return JSON.parse(content);
  } catch {
    throw new DeepSeekInvalidJsonError();
  }
}

export async function callDeepSeekJson(prompt: DeepSeekJsonPrompt): Promise<unknown> {
  const response = await fetch("https://api.deepseek.com/chat/completions", {
    method: "POST",
    headers: {
      Authorization: `Bearer ${getApiKey()}`,
      "Content-Type": "application/json"
    },
    body: JSON.stringify({
      model: "deepseek-chat",
      response_format: { type: "json_object" },
      temperature: prompt.temperature ?? 0.2,
      max_tokens: prompt.maxTokens ?? 4000,
      messages: [
        { role: "system", content: prompt.system },
        { role: "user", content: prompt.user }
      ]
    })
  });

  if (!response.ok) {
    throw new DeepSeekProviderError(`DeepSeek provider returned HTTP ${response.status}.`);
  }

  let payload: unknown;
  try {
    payload = await response.json();
  } catch {
    throw new DeepSeekProviderError("DeepSeek provider response was not JSON.");
  }

  const content = (payload as { choices?: Array<{ message?: { content?: unknown } }> }).choices?.[0]?.message?.content;

  if (typeof content !== "string") {
    throw new DeepSeekProviderError("DeepSeek provider response did not include message content.");
  }

  return parseProviderContent(content);
}
