import React from "react";

import { ProtectedAppShell } from "@/components/layout/ProtectedAppShell";
import { ReviewSession } from "@/components/review/ReviewSession";
import { requireCurrentUserForPage } from "@/lib/auth/page";
import { listDueReviewCardsForUser } from "@/lib/db/cards";

export default async function ReviewPage() {
  const user = await requireCurrentUserForPage("/review");
  const cards = await listDueReviewCardsForUser(user.id, new Date());

  return (
    <ProtectedAppShell active="review" userEmail={user.email}>
      <ReviewSession cards={cards} />
    </ProtectedAppShell>
  );
}
