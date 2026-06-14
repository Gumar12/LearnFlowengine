import "server-only";

import { NextResponse } from "next/server";

import { requireCurrentUser } from "../../../../../lib/auth";
import { enqueueImageJobs } from "../../../../../lib/ai/images/queue";
import { getDeckForUser } from "../../../../../lib/db/decks";

type RouteParams = {
  id: string;
};

type RouteContext = {
  params: Promise<RouteParams>;
};

type ImageRouteErrorCode = "UNAUTHORIZED" | "NOT_FOUND";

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

function isEligibleCard(card: { id: string; imagePrompt: string | null; imageStatus: string }) {
  return Boolean(card.imagePrompt) && (card.imageStatus === "PENDING" || card.imageStatus === "FAILED");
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
  const deck = await getDeckForUser(id, user.id);

  if (!deck) {
    return errorResponse("NOT_FOUND", "Deck not found.", 404);
  }

  const cardIds = deck.cards.filter(isEligibleCard).map((card) => card.id);
  const result = await enqueueImageJobs(cardIds, user.id);

  return NextResponse.json({ queued: result.queued }, { status: 202 });
}
