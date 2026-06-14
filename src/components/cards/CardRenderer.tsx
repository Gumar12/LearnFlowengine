"use client";

import React from "react";
import type { z } from "zod";

import type { cardResponseSchema } from "@/lib/validation/cards";
import { FillBlanksCard } from "./FillBlanksCard";
import { FlashcardCard } from "./FlashcardCard";
import { ImageSlot } from "./ImageSlot";
import { QuizCard } from "./QuizCard";
import { SpotFlawCard } from "./SpotFlawCard";
import { TerminalPuzzleCard } from "./TerminalPuzzleCard";

export type CardResponse = z.infer<typeof cardResponseSchema>;

type CardRendererProps = {
  card: CardResponse;
};

export function CardRenderer({ card }: CardRendererProps) {
  const resetKey = card.id;

  return (
    <article className="space-y-4" data-testid={`card-renderer-${card.id}`}>
      <ImageSlot
        status={card.imageStatus}
        imageUrl={card.imageUrl}
        imageError={card.imageError}
        prompt={card.imagePrompt ?? undefined}
        alt={card.title}
      />

      {card.type === "FLASHCARD" ? (
        <FlashcardCard
          question={card.content.question}
          answer={card.content.answer}
          resetKey={resetKey}
        />
      ) : null}

      {card.type === "QUIZ" ? (
        <QuizCard
          question={card.content.question}
          options={card.content.options}
          correctIndex={card.content.correctIndex}
          explanation={card.content.explanation}
          resetKey={resetKey}
        />
      ) : null}

      {card.type === "TERMINAL_PUZZLE" ? (
        <TerminalPuzzleCard
          instruction={card.content.instruction}
          puzzleBlocks={card.content.puzzleBlocks}
          acceptedCommands={card.content.acceptedCommands}
          resetKey={resetKey}
        />
      ) : null}

      {card.type === "FILL_BLANKS" ? (
        <FillBlanksCard
          codeTemplate={card.content.codeTemplate}
          answers={card.content.answers}
          explanation={card.content.explanation}
          resetKey={resetKey}
        />
      ) : null}

      {card.type === "SPOT_FLAW" ? (
        <SpotFlawCard
          codeLines={card.content.codeLines}
          flawedLineIndex={card.content.flawedLineIndex}
          vulnerabilityName={card.content.vulnerabilityName}
          explanation={card.content.explanation}
          resetKey={resetKey}
        />
      ) : null}
    </article>
  );
}
