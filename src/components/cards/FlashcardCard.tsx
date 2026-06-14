"use client";

import React, { useId, useState } from "react";
import { CheckCircle2, HelpCircle } from "lucide-react";

type FlashcardCardProps = {
  question: string;
  answer: string;
  resetKey?: React.Key;
};

export function FlashcardCard({ question, answer, resetKey }: FlashcardCardProps) {
  const contentKey = resetKey ?? `${question}\u001f${answer}`;

  return <FlashcardCardContent key={contentKey} question={question} answer={answer} />;
}

function FlashcardCardContent({ question, answer }: Omit<FlashcardCardProps, "resetKey">) {
  const [flipped, setFlipped] = useState(false);
  const contentId = useId();

  return (
    <button
      type="button"
      aria-labelledby={contentId}
      aria-pressed={flipped}
      onClick={() => setFlipped((current) => !current)}
      className="perspective w-full cursor-pointer select-none text-left"
    >
      <div
        className={`preserve-3d relative min-h-72 w-full rounded-2xl border p-8 shadow-2xl transition duration-700 ${
          flipped ? "rotate-y-180 border-[#16a34a]/30 bg-[#052e16]/20" : "border-[#052e16] bg-[#0b0f12]"
        }`}
      >
        <div className={flipped ? "rotate-y-180" : ""}>
          <div className="mb-6 flex items-center justify-between">
            <span className="lf-tag">{flipped ? "Answer" : "Flashcard"}</span>
            {flipped ? <CheckCircle2 className="h-4 w-4 text-[#4ade80]" aria-hidden="true" /> : <HelpCircle className="h-4 w-4 text-gray-600" aria-hidden="true" />}
          </div>
          <div className="flex min-h-36 items-center justify-center text-center">
            <p id={contentId} className="whitespace-pre-wrap text-base font-medium leading-7 text-gray-100">
              {flipped ? answer : question}
            </p>
          </div>
          <p className="mt-6 text-center text-[10px] font-medium text-[#9ca3af]">
            {flipped ? "Click to return to the question" : "Click to reveal the answer"}
          </p>
        </div>
      </div>
    </button>
  );
}
