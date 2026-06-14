import "server-only";

import { NextResponse } from "next/server";

import { requireCurrentUser } from "../../../../../lib/auth";
import { getCardForUser } from "../../../../../lib/db/cards";
import { updateCardReview } from "../../../../../lib/db/decks";
import {
  InvalidJsonBodyError,
  RequestBodyTooLargeError,
  contentLengthExceedsLimit,
  readJsonBodyWithLimit
} from "../../../../../lib/http/body";
import { calculateSM2 } from "../../../../../lib/sm2";

type RouteParams = {
  id: string;
};

type ReviewRouteContext = {
  params: Promise<RouteParams>;
};

type ReviewRequestBody = {
  quality: number;
};

type ReviewRouteErrorCode =
  | "UNAUTHORIZED"
  | "REQUEST_TOO_LARGE"
  | "INVALID_JSON"
  | "INVALID_QUALITY"
  | "NOT_FOUND";

type ReviewRouteError = {
  error: {
    code: ReviewRouteErrorCode;
    message: string;
  };
};

const maxReviewRequestBytes = 64 * 1024;

function isReviewRequestBody(value: unknown): value is ReviewRequestBody {
  if (typeof value !== "object" || value === null) {
    return false;
  }

  const quality = (value as { quality?: unknown }).quality;

  return (
    typeof quality === "number" &&
    Number.isInteger(quality) &&
    quality >= 0 &&
    quality <= 5
  );
}

function errorResponse(
  code: ReviewRouteErrorCode,
  message: string,
  status: number
) {
  return NextResponse.json(
    {
      error: {
        code,
        message
      }
    } satisfies ReviewRouteError,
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

export async function POST(
  request: Request,
  { params }: ReviewRouteContext
) {
  let user: Awaited<ReturnType<typeof requireCurrentUser>>;

  try {
    user = await requireCurrentUser();
  } catch (error) {
    if (isUnauthorizedError(error)) {
      return errorResponse("UNAUTHORIZED", "Authentication required.", 401);
    }

    throw error;
  }

  let body: unknown;

  if (contentLengthExceedsLimit(request, maxReviewRequestBytes)) {
    return errorResponse("REQUEST_TOO_LARGE", "Request body is too large.", 413);
  }

  try {
    body = await readJsonBodyWithLimit(request, maxReviewRequestBytes);
  } catch (error) {
    if (error instanceof RequestBodyTooLargeError) {
      return errorResponse("REQUEST_TOO_LARGE", "Request body is too large.", 413);
    }

    if (error instanceof InvalidJsonBodyError) {
      return errorResponse("INVALID_JSON", "Request body must be valid JSON.", 400);
    }

    return errorResponse("INVALID_JSON", "Request body must be valid JSON.", 400);
  }

  if (!isReviewRequestBody(body)) {
    return errorResponse(
      "INVALID_QUALITY",
      "quality must be an integer between 0 and 5.",
      400
    );
  }

  const { id } = await params;
  const card = await getCardForUser(id, user.id);

  if (!card) {
    return errorResponse("NOT_FOUND", "Card not found.", 404);
  }

  const review = calculateSM2(
    {
      repetitions: card.repetitions,
      interval: card.interval,
      easeFactor: card.easeFactor
    },
    body.quality
  );

  const updatedCard = await updateCardReview(id, user.id, review);

  if (!updatedCard) {
    return errorResponse("NOT_FOUND", "Card not found.", 404);
  }

  return NextResponse.json({ card: updatedCard });
}
