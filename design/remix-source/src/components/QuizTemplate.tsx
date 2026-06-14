import { useState } from "react";
import { List, Info } from "lucide-react";
import { Card } from "../types";

interface QuizTemplateProps {
  card: Card;
  showResolution: boolean;
  setShowResolution: (val: boolean) => void;
}

export default function QuizTemplate({ card, showResolution, setShowResolution }: QuizTemplateProps) {
  if (card.type !== "QUIZ") return null;
  const { question, options, correct_index, explanation } = card.content;
  const [selectedIdx, setSelectedIdx] = useState<number | null>(null);

  const selectOption = (idx: number) => {
    if (showResolution) return;
    setSelectedIdx(idx);
    setShowResolution(true);
  };

  return (
    <div id={`quiz-container-${card.id}`} className="bg-dark-900 border border-emerald-950/20 rounded-2xl p-6 md:p-8 space-y-6 shadow-xl">
      <div className="flex items-center justify-between">
        <span className="px-2.5 py-1 rounded bg-brand-950/40 border border-brand-500/10 text-[9px] font-mono tracking-wider uppercase text-brand-400">
          Quiz
        </span>
        <List className="w-4 h-4 text-gray-600" />
      </div>

      <h3 className="text-base font-semibold leading-relaxed text-gray-100 tracking-wide">
        {question}
      </h3>

      <div className="space-y-3">
        {options.map((opt, idx) => {
          let btnStyle = "border-emerald-950/20 hover:border-brand-500/30 bg-dark-950 text-gray-300";
          
          if (showResolution) {
            if (idx === correct_index) {
              btnStyle = "bg-brand-950/60 border-brand-500 text-brand-300 font-medium";
            } else if (idx === selectedIdx) {
              btnStyle = "bg-red-950/40 border-red-500 text-red-300 font-medium";
            } else {
              btnStyle = "border-emerald-950/10 opacity-40 bg-dark-950 text-gray-500 cursor-not-allowed";
            }
          }

          return (
            <button
              id={`quiz-option-${card.id}-${idx}`}
              key={idx}
              onClick={() => selectOption(idx)}
              disabled={showResolution}
              className={`w-full text-left px-5 py-4 rounded-xl border text-xs leading-relaxed transition-all duration-200 ${btnStyle}`}
            >
              {opt}
            </button>
          );
        })}
      </div>

      {showResolution && (
        <div id={`quiz-explanation-${card.id}`} className="bg-dark-950 border border-emerald-950/30 rounded-xl p-5 text-xs leading-relaxed text-gray-400 animate-fadeIn flex gap-3.5">
          <Info className="w-4.5 h-4.5 text-brand-400 shrink-0 mt-0.5" />
          <div>
            <span className="font-bold text-gray-300 font-sans">Методическое пояснение: </span>
            <span className="font-sans leading-relaxed">{explanation}</span>
          </div>
        </div>
      )}
    </div>
  );
}
