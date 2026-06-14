import React from "react";
import { notFound } from "next/navigation";

import { DeckDetail } from "@/components/decks/DeckDetail";
import { ProtectedAppShell } from "@/components/layout/ProtectedAppShell";
import { requireCurrentUserForPage } from "@/lib/auth/page";
import { getDeckForUser } from "@/lib/db/decks";

type DeckPageProps = {
  params: Promise<{ deckId: string }>;
};

export default async function DeckPage({ params }: DeckPageProps) {
  const { deckId } = await params;
  const user = await requireCurrentUserForPage(`/decks/${encodeURIComponent(deckId)}`);
  const deck = await getDeckForUser(deckId, user.id);

  if (!deck) {
    notFound();
  }

  return (
    <ProtectedAppShell active="dashboard" userEmail={user.email}>
      <DeckDetail deck={deck} />
    </ProtectedAppShell>
  );
}
