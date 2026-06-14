import { NextResponse } from "next/server";

import { requireCurrentUser } from "../../../../lib/auth/session";
import {
  DeepSeekInvalidJsonError,
  DeepSeekNotConfiguredError,
  DeepSeekProviderError
} from "../../../../lib/ai/text/deepseek";
import { generateDeckForUser } from "../../../../lib/ai/text/generate";
import { AIInvalidJsonError, generateDeckRouteRequestSchema } from "../../../../lib/ai/text/schemas";
import {
  InvalidJsonBodyError,
  RequestBodyTooLargeError,
  contentLengthExceedsLimit,
  readJsonBodyWithLimit
} from "../../../../lib/http/body";

type GenerateRouteErrorCode =
  | "UNAUTHORIZED"
  | "REQUEST_TOO_LARGE"
  | "INVALID_JSON"
  | "INVALID_REQUEST"
  | "AI_INVALID_JSON"
  | "AI_PROVIDER_ERROR"
  | "AI_NOT_CONFIGURED";

const maxGenerateRequestBytes = 64 * 1024;

function errorResponse(code: GenerateRouteErrorCode, message: string, status: number) {
  return NextResponse.json(
    {
      error: {
        code,
        message
      }
    },
    { status }
  );
}

function isUnauthorizedError(error: unknown) {
  return (
    typeof error === "object" &&
    error !== null &&
    (error as { code?: unknown; status?: unknown }).code === "UNAUTHORIZED" &&
    (error as { status?: unknown }).status === 401
  );
}

function mapAiError(error: unknown) {
  if (error instanceof DeepSeekNotConfiguredError) {
    return errorResponse("AI_NOT_CONFIGURED", "AI provider is not configured.", 503);
  }

  if (error instanceof DeepSeekProviderError) {
    return errorResponse("AI_PROVIDER_ERROR", "AI provider request failed.", 502);
  }

  if (error instanceof DeepSeekInvalidJsonError || error instanceof AIInvalidJsonError) {
    return errorResponse("AI_INVALID_JSON", "AI provider returned invalid JSON.", 502);
  }

  throw error;
}

export async function POST(request: Request) {
  let user: Awaited<ReturnType<typeof requireCurrentUser>>;

  try {
    user = await requireCurrentUser();
  } catch (error) {
    if (isUnauthorizedError(error)) {
      return errorResponse("UNAUTHORIZED", "Authentication required.", 401);
    }

    throw error;
  }

  if (contentLengthExceedsLimit(request, maxGenerateRequestBytes)) {
    return errorResponse("REQUEST_TOO_LARGE", "Request body is too large.", 413);
  }

  let body: unknown;
  try {
    body = await readJsonBodyWithLimit(request, maxGenerateRequestBytes);
  } catch (error) {
    if (error instanceof RequestBodyTooLargeError) {
      return errorResponse("REQUEST_TOO_LARGE", "Request body is too large.", 413);
    }

    if (error instanceof InvalidJsonBodyError) {
      return errorResponse("INVALID_JSON", "Request body must be valid JSON.", 400);
    }

    return errorResponse("INVALID_JSON", "Request body must be valid JSON.", 400);
  }

  const parsedRequest = generateDeckRouteRequestSchema.safeParse(body);
  if (!parsedRequest.success) {
    return errorResponse("INVALID_REQUEST", "Generate request did not match schema.", 400);
  }

  try {
    const deck = await generateDeckForUser({
      userId: user.id,
      ...parsedRequest.data
    });

    return NextResponse.json({ deck });
  } catch (error) {
    return mapAiError(error);
  }
}
