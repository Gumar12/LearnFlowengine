import React from "react";
import type { z } from "zod";
import { CalendarDays, ImageIcon, Layers } from "lucide-react";

import { CardRenderer } from "../cards";
import { ImageQueueButton } from "./ImageQueueButton";
import type { deckWithCardsResponseSchema } from "../../lib/validation/cards";

export type DeckWithCards = z.infer<typeof deckWithCardsResponseSchema>;

type DeckDetailProps = {
  deck: DeckWithCards;
};

function formatDate(value: Date) {
  return new Intl.DateTimeFormat("en", {
    dateStyle: "medium"
  }).format(value);
}

export function DeckDetail({ deck }: DeckDetailProps) {
  const eligibleImageCount = deck.cards.filter(
    (card) => card.imagePrompt && (card.imageStatus === "PENDING" || card.imageStatus === "FAILED")
  ).length;

  return (
    <div className="mx-auto w-full max-w-5xl space-y-8">
      <header className="lf-panel p-5 sm:p-6">
        <p className="lf-micro-label">Deck detail</p>
        <div className="mt-3 flex flex-col gap-5 md:flex-row md:items-end md:justify-between">
          <div>
            <h1 className="text-3xl font-bold leading-tight text-white">{deck.title}</h1>
            <p className="mt-2 max-w-3xl text-sm leading-6 text-[#9ca3af]">{deck.description}</p>
          </div>
          <div className="lf-stat-card min-w-36">
            <p className="lf-micro-label">Cards</p>
            <p className="mt-2 flex items-center gap-2 text-2xl font-bold text-white">
              <Layers className="h-5 w-5 text-[#4ade80]" aria-hidden="true" />
              {deck.cards.length}
            </p>
          </div>
        </div>
        <div className="mt-5">
          <ImageQueueButton deckId={deck.id} eligibleCount={eligibleImageCount} />
        </div>
      </header>

      <section className="space-y-5">
        {deck.cards.map((card, index) => (
          <article key={card.id} className="lf-panel space-y-5 p-5">
            <header className="flex flex-col gap-4 border-b border-[#052e16] pb-4 md:flex-row md:items-center md:justify-between">
              <div>
                <p className="lf-micro-label">
                  Card {index + 1} / {card.type.replaceAll("_", " ")}
                </p>
                <h2 className="mt-2 text-lg font-bold text-white">{card.title}</h2>
              </div>
              <dl className="grid gap-2 text-xs text-[#9ca3af] sm:grid-cols-2">
                <div className="rounded-lg border border-[#052e16] bg-[#06080a] px-3 py-2">
                  <dt className="flex items-center gap-1.5 font-semibold text-gray-200">
                    <ImageIcon className="h-3.5 w-3.5 text-[#4ade80]" aria-hidden="true" />
                    Image
                  </dt>
                  <dd className="mt-1 font-mono text-[10px] uppercase tracking-wider text-[#4ade80]">{card.imageStatus}</dd>
                </div>
                <div className="rounded-lg border border-[#052e16] bg-[#06080a] px-3 py-2">
                  <dt className="flex items-center gap-1.5 font-semibold text-gray-200">
                    <CalendarDays className="h-3.5 w-3.5 text-[#4ade80]" aria-hidden="true" />
                    Next review
                  </dt>
                  <dd className="mt-1">{formatDate(card.nextReviewDate)}</dd>
                </div>
              </dl>
            </header>
            {card.imageError ? (
              <p className="rounded-xl border border-red-500/30 bg-red-950/20 px-3 py-2 text-sm text-red-300">Image error: {card.imageError}</p>
            ) : null}
            <CardRenderer card={card} />
          </article>
        ))}
      </section>
    </div>
  );
}
