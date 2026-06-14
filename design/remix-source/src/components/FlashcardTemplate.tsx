import { useState } from "react";
import { HelpCircle, CheckCircle2 } from "lucide-react";
import { Card } from "../types";

interface FlashcardTemplateProps {
  card: Card;
  showResolution: boolean;
  setShowResolution: (val: boolean | ((prev: boolean) => boolean)) => void;
}

export default function FlashcardTemplate({ card, showResolution, setShowResolution }: FlashcardTemplateProps) {
  if (card.type !== "FLASHCARD") return null;
  const { question, answer } = card.content;

  return (
    <div 
      id={`flashcard-container-${card.id}`}
      onClick={() => setShowResolution((prev) => !prev)}
      className="perspective w-full cursor-pointer select-none"
    >
      <div 
        id={`flashcard-inner-${card.id}`}
        className={`relative w-full h-72 transition-transform duration-700 preserve-3d rounded-2xl border border-brand-950/40 ${showResolution ? 'rotate-y-180' : ''}`}
      >
        {/* Front Side */}
        <div 
          id={`flashcard-front-${card.id}`}
          className="absolute inset-0 backface-hidden bg-dark-900 rounded-2xl p-8 flex flex-col justify-between shadow-2xl border border-emerald-950/20"
        >
          <div className="flex items-center justify-between">
            <span className="px-2.5 py-1 rounded bg-brand-950/40 border border-brand-500/10 text-[9px] font-mono tracking-wider uppercase text-brand-400">
              Flashcard
            </span>
            <HelpCircle className="w-4 h-4 text-gray-600" />
          </div>
          
          <div className="text-center my-auto px-4">
            <h3 className="text-base font-medium leading-relaxed text-gray-100 font-sans tracking-wide">
              {question}
            </h3>
          </div>
          
          <p className="text-[10px] text-gray-500 text-center font-medium font-sans">
            Нажмите на карточку, чтобы перевернуть её и увидеть ответ
          </p>
        </div>

        {/* Back Side */}
        <div 
          id={`flashcard-back-${card.id}`}
          className="absolute inset-0 backface-hidden rotate-y-180 bg-brand-950/10 border border-brand-500/30 rounded-2xl p-8 flex flex-col justify-between shadow-2xl"
        >
          <div className="flex items-center justify-between">
            <span className="px-2.5 py-1 rounded text-[9px] font-mono tracking-wider uppercase text-brand-300 bg-brand-950/60 border border-brand-500/20">
              Ответ
            </span>
            <CheckCircle2 className="w-4 h-4 text-brand-400" />
          </div>
          
          <div className="overflow-y-auto my-auto pr-1 max-h-40">
            <p className="text-sm text-gray-200 leading-relaxed font-normal whitespace-pre-wrap font-sans">
              {answer}
            </p>
          </div>
          
          <p className="text-[10px] text-brand-400/80 text-center font-medium font-sans">
            Переверните обратно, кликнув ещё раз
          </p>
        </div>
      </div>
    </div>
  );
}
