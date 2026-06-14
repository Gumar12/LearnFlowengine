"use client";

import React, { useState } from "react";
import type { z } from "zod";
import Link from "next/link";
import { AlertCircle, ArrowLeft, CheckCircle2, Loader2 } from "lucide-react";

import { CardRenderer, QualityBar } from "../cards";
import type { cardResponseSchema } from "../../lib/validation/cards";

type CardResponse = z.infer<typeof cardResponseSchema>;

export type DueReviewCard = CardResponse & {
  deck: {
    id: string;
    title: string;
    description: string;
    createdAt: Date;
  };
};

type ReviewSessionProps = {
  cards: DueReviewCard[];
};

function errorMessageFromPayload(payload: unknown, fallback: string) {
  if (typeof payload === "object" && payload !== null) {
    const error = (payload as { error?: unknown }).error;

    if (typeof error === "object" && error !== null) {
      const message = (error as { message?: unknown }).message;

      if (typeof message === "string" && message.trim()) {
        return message;
      }
    }
  }

  return fallback;
}

async function readJson(response: Response) {
  try {
    return await response.json();
  } catch {
    return null;
  }
}

export function ReviewSession({ cards }: ReviewSessionProps) {
  const [currentIndex, setCurrentIndex] = useState(0);
  const [submittingQuality, setSubmittingQuality] = useState<number | null>(null);
  const [error, setError] = useState<string | null>(null);
  const currentCard = cards[currentIndex];
  const progress = cards.length > 0 ? Math.min(((currentIndex + 1) / cards.length) * 100, 100) : 0;

  const submitQuality = async (quality: number) => {
    if (!currentCard || submittingQuality !== null) {
      return;
    }

    setSubmittingQuality(quality);
    setError(null);

    try {
      const response = await fetch(`/api/cards/${currentCard.id}/review`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ quality })
      });
      const payload = await readJson(response);

      if (!response.ok) {
        throw new Error(errorMessageFromPayload(payload, "Unable to submit this review."));
      }

      setCurrentIndex((index) => index + 1);
    } catch (reviewError) {
      setError(reviewError instanceof Error ? reviewError.message : "Unable to submit this review.");
    } finally {
      setSubmittingQuality(null);
    }
  };

  if (cards.length === 0) {
    return (
      <section className="lf-panel mx-auto max-w-3xl p-8 text-center">
        <CheckCircle2 className="mx-auto h-8 w-8 text-[#4ade80]" aria-hidden="true" />
        <h1 className="mt-3 text-2xl font-bold text-white">No due cards</h1>
        <p className="mt-2 text-sm text-[#9ca3af]">Your review queue is clear for now.</p>
        <Link href="/" className="lf-button-secondary mt-6">
          <ArrowLeft className="h-4 w-4" aria-hidden="true" />
          Back to decks
        </Link>
      </section>
    );
  }

  if (!currentCard) {
    return (
      <section className="mx-auto max-w-3xl rounded-xl border border-[#16a34a]/30 bg-[#052e16]/30 p-8 text-center shadow-2xl">
        <CheckCircle2 className="mx-auto h-8 w-8 text-[#4ade80]" aria-hidden="true" />
        <h1 className="mt-3 text-2xl font-bold text-white">Review complete</h1>
        <p className="mt-2 text-sm text-[#9ca3af]">You reviewed {cards.length} cards.</p>
        <Link href="/" className="lf-button-primary mt-6">
          Back to decks
        </Link>
      </section>
    );
  }

  return (
    <div className="mx-auto w-full max-w-4xl space-y-6">
      <header className="lf-panel p-5 sm:p-6">
        <div className="flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between">
          <div>
            <Link href="/" className="mb-4 inline-flex items-center gap-2 text-xs font-semibold text-[#9ca3af] transition hover:text-white">
              <ArrowLeft className="h-4 w-4" aria-hidden="true" />
              Back to decks
            </Link>
            <p className="lf-micro-label">
              Review {currentIndex + 1} of {cards.length} / {currentCard.deck.title}
            </p>
            <h1 className="mt-2 text-3xl font-bold leading-tight text-white">{currentCard.title}</h1>
          </div>
          <div className="rounded-xl border border-[#052e16] bg-[#06080a] px-4 py-3 text-right">
            <p className="lf-micro-label">Progress</p>
            <p className="mt-1 text-sm font-bold text-[#4ade80]">{Math.round(progress)}%</p>
          </div>
        </div>
        <div className="mt-5 h-1.5 overflow-hidden rounded-full border border-[#052e16] bg-[#06080a]">
          <div className="h-full bg-[#16a34a] transition-all" style={{ width: `${progress}%` }} />
        </div>
      </header>

      {error ? (
        <div role="alert" className="flex gap-3 rounded-xl border border-red-500/30 bg-red-950/20 p-4 text-sm text-red-300">
          <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
          <span>{error}</span>
        </div>
      ) : null}

      <section className="mx-auto max-w-3xl">
        <CardRenderer card={currentCard} />
      </section>

      <section className="lf-panel p-5">
        <div className="mb-4 flex items-center justify-between gap-3">
          <div>
            <p className="lf-micro-label">SM-2 rating</p>
            <h2 className="mt-1 text-lg font-bold text-white">Rate recall quality</h2>
            <p className="mt-1 text-sm text-[#9ca3af]">Submit a rating after answering the card.</p>
          </div>
          {submittingQuality !== null ? (
            <div role="status" className="inline-flex items-center gap-2 text-sm text-[#9ca3af]">
              <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
              Submitting review...
            </div>
          ) : null}
        </div>
        <QualityBar onRate={submitQuality} />
      </section>
    </div>
  );
}
