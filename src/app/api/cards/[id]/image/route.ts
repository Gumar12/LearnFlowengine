import "server-only";

import { NextResponse } from "next/server";

import { requireCurrentUser } from "../../../../../lib/auth";
import { enqueueImageJobs } from "../../../../../lib/ai/images/queue";
import { getCardForUser } from "../../../../../lib/db/cards";

type RouteParams = {
  id: string;
};

type RouteContext = {
  params: Promise<RouteParams>;
};

type ImageRouteErrorCode = "UNAUTHORIZED" | "NOT_FOUND" | "IMAGE_PROMPT_REQUIRED";

function errorResponse(code: ImageRouteErrorCode, message: string, status: number) {
  return NextResponse.json({ error: { code, message } }, { status });
}

function isUnauthorizedError(error: unknown) {
  return (
    typeof error === "object" &&
    error !== null &&
    (error as { code?: unknown; status?: unknown }).code === "UNAUTHORIZED" &&
    (error as { status?: unknown }).status === 401
  );
}

export async function POST(_request: Request, { params }: RouteContext) {
  let user: Awaited<ReturnType<typeof requireCurrentUser>>;

  try {
    user = await requireCurrentUser();
  } catch (error) {
    if (isUnauthorizedError(error)) {
      return errorResponse("UNAUTHORIZED", "Authentication required.", 401);
    }

    throw error;
  }

  const { id } = await params;
  const card = await getCardForUser(id, user.id);

  if (!card) {
    return errorResponse("NOT_FOUND", "Card not found.", 404);
  }

  if (!card.imagePrompt) {
    return errorResponse("IMAGE_PROMPT_REQUIRED", "Card has no image prompt.", 400);
  }

  const result = await enqueueImageJobs([card.id], user.id);

  return NextResponse.json({ queued: result.queued }, { status: 202 });
}
