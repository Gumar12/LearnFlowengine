"use client";

import React, { useState } from "react";
import { Info, List } from "lucide-react";
import { checkQuizAnswer } from "../../lib/cards/checkers";

type QuizCardProps = {
  question: string;
  options: string[];
  correctIndex: number;
  explanation: string;
  resetKey?: React.Key;
};

export function QuizCard({ question, options, correctIndex, explanation, resetKey }: QuizCardProps) {
  const contentKey = resetKey ?? `${question}\u001f${options.join("\u001f")}\u001f${correctIndex}\u001f${explanation}`;

  return <QuizCardContent key={contentKey} question={question} options={options} correctIndex={correctIndex} explanation={explanation} />;
}

function QuizCardContent({ question, options, correctIndex, explanation }: Omit<QuizCardProps, "resetKey">) {
  const [selectedIndex, setSelectedIndex] = useState<number | null>(null);
  const locked = selectedIndex !== null;
  const answeredCorrectly = checkQuizAnswer({ selectedIndex, correctIndex }).correct;

  return (
    <section className="rounded-2xl border border-[#052e16] bg-[#0b0f12] p-6 text-gray-100 shadow-xl md:p-8">
      <div className="mb-6 flex items-center justify-between">
        <span className="lf-tag">Quiz</span>
        <List className="h-4 w-4 text-gray-600" aria-hidden="true" />
      </div>
      <p className="mb-5 text-base font-semibold leading-7 tracking-wide text-gray-100">{question}</p>
      <div className="space-y-3">
        {options.map((option, index) => {
          const isSelected = selectedIndex === index;
          const isCorrect = checkQuizAnswer({ selectedIndex: index, correctIndex }).correct;
          const state = locked ? (isCorrect ? "correct" : isSelected ? "incorrect" : "idle") : "idle";

          return (
            <button
              type="button"
              key={`${option}-${index}`}
              aria-pressed={isSelected}
              data-state={state}
              disabled={locked}
              onClick={() => setSelectedIndex(index)}
              className="w-full rounded-xl border border-[#052e16] bg-[#06080a] px-5 py-4 text-left text-xs leading-relaxed text-gray-300 transition enabled:hover:border-[#16a34a]/50 disabled:cursor-default disabled:opacity-55 data-[state=correct]:border-[#16a34a] data-[state=correct]:bg-[#052e16]/60 data-[state=correct]:font-semibold data-[state=correct]:text-[#4ade80] data-[state=incorrect]:border-red-500 data-[state=incorrect]:bg-red-950/40 data-[state=incorrect]:font-semibold data-[state=incorrect]:text-red-300"
            >
              {option}
            </button>
          );
        })}
      </div>
      {locked ? (
        <div
          role="status"
          aria-live="polite"
          className="mt-5 flex gap-3 rounded-xl border border-[#052e16] bg-[#06080a] p-5 text-xs leading-relaxed text-gray-400"
        >
          <Info className="mt-0.5 h-4 w-4 shrink-0 text-[#4ade80]" aria-hidden="true" />
          <p>
            <span className="font-bold text-gray-200">{answeredCorrectly ? "Correct answer." : "Incorrect answer."}</span>{" "}
            {!answeredCorrectly ? <span>Correct answer: {options[correctIndex]}. </span> : null}
            <span>{explanation}</span>
          </p>
        </div>
      ) : null}
    </section>
  );
}
