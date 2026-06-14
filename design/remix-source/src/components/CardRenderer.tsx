import { useEffect, useState } from "react";
import { Image, Loader2 } from "lucide-react";
import { Card } from "../types";
import FlashcardTemplate from "./FlashcardTemplate";
import QuizTemplate from "./QuizTemplate";
import TerminalPuzzleTemplate from "./TerminalPuzzleTemplate";
import FillBlanksTemplate from "./FillBlanksTemplate";
import SpotFlawTemplate from "./SpotFlawTemplate";

interface CardRendererProps {
  card: Card;
  showResolution: boolean;
  setShowResolution: (val: boolean | ((prev: boolean) => boolean)) => void;
  onRateSM2: (quality: number) => void;
  onImageLoaded: (cardId: string, imageUrl: string) => void;
}

export default function CardRenderer({ 
  card, 
  showResolution, 
  setShowResolution, 
  onRateSM2, 
  onImageLoaded 
}: CardRendererProps) {
  const [internalLoading, setInternalLoading] = useState(false);

  // Auto-trigger image generation if imageStatus is pending
  useEffect(() => {
    if (card.imageStatus === "PENDING" && !card.imageUrl && !internalLoading) {
      setInternalLoading(true);
      fetch("/api/generate-image", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ prompt: card.imagePrompt }),
      })
        .then((res) => res.json())
        .then((data) => {
          if (data.imageUrl) {
            onImageLoaded(card.id, data.imageUrl);
          }
        })
        .catch((err) => {
          console.error("Failed to generate image automatically:", err);
        })
        .finally(() => {
          setInternalLoading(false);
        });
    }
  }, [card.id, card.imageStatus, card.imageUrl, card.imagePrompt, onImageLoaded, internalLoading]);

  const renderImage = () => {
    if (card.imageStatus === "PENDING" || internalLoading) {
      // Shimmer pulsed block as described in spec
      return (
        <div id={`image-shimmer-${card.id}`} className="w-full h-48 rounded-xl bg-[#0b0f12] border border-[#052e16] flex flex-col items-center justify-center gap-3 animate-pulse mb-6">
          <Loader2 className="w-6 h-6 text-[#16a34a] animate-spin" />
          <span className="text-[10px] text-[#9ca3af] font-mono tracking-wider uppercase">
            FLUX Генерация иллюстрации...
          </span>
        </div>
      );
    }

    if (card.imageUrl) {
      return (
        <div id={`image-frame-${card.id}`} className="relative w-full h-48 rounded-xl overflow-hidden mb-6 border border-[#052e16] shadow-2xl group">
          <img 
            src={card.imageUrl} 
            alt={card.imagePrompt} 
            className="w-full h-full object-cover transition-transform duration-500 group-hover:scale-105" 
          />
          <div className="absolute bottom-0 inset-x-0 bg-gradient-to-t from-[#06080a]/90 via-[#06080a]/50 to-transparent p-4 flex items-end justify-between">
            <span className="text-[10px] font-mono text-[#9ca3af] flex items-center gap-1.5 bg-[#06080a]/60 px-2.5 py-1 rounded-md border border-[#052e16]">
              <Image className="w-3.5 h-3.5 text-[#4ade80]" />
              Векторная модель: "{card.imagePrompt}"
            </span>
          </div>
        </div>
      );
    }

    return null;
  };

  const renderActiveTemplate = () => {
    switch (card.type) {
      case "FLASHCARD":
        return (
          <FlashcardTemplate 
            card={card} 
            showResolution={showResolution} 
            setShowResolution={setShowResolution} 
          />
        );
      case "QUIZ":
        return (
          <QuizTemplate 
            card={card} 
            showResolution={showResolution} 
            setShowResolution={setShowResolution} 
          />
        );
      case "TERMINAL_PUZZLE":
        return (
          <TerminalPuzzleTemplate 
            card={card} 
            showResolution={showResolution} 
            setShowResolution={setShowResolution} 
          />
        );
      case "FILL_BLANKS":
        return (
          <FillBlanksTemplate 
            card={card} 
            showResolution={showResolution} 
            setShowResolution={setShowResolution} 
          />
        );
      case "SPOT_FLAW":
        return (
          <SpotFlawTemplate 
            card={card} 
            showResolution={showResolution} 
            setShowResolution={setShowResolution} 
          />
        );
      default:
        return null;
    }
  };

  return (
    <div id={`card-viewport-${card.id}`} className="space-y-6">
      {renderImage()}

      {renderActiveTemplate()}

      {/* SM-2 feedback ratings panel - revealed contextually as requested */}
      {showResolution && (
        <div id={`rating-panel-${card.id}`} className="bg-[#0b0f12] border border-[#052e16] rounded-xl p-6 md:p-8 space-y-4 shadow-2xl animate-fadeIn">
          <div className="text-center space-y-1">
            <h4 className="text-xs font-bold uppercase tracking-wider text-[#4ade80]">
              Оцените степень усвоения материала
            </h4>
            <p className="text-[10px] text-[#9ca3af] font-sans">
              Калибровка интервального показа по научной формуле SuperMemo-2
            </p>
          </div>
          
          <div className="grid grid-cols-2 sm:grid-cols-6 gap-2.5">
            {[
              { q: 0, label: "0", desc: "Абсолютно забыл" },
              { q: 1, label: "1", desc: "Тяжело вспомнить" },
              { q: 2, label: "2", desc: "Допустил ошибки" },
              { q: 3, label: "3", desc: "Вспомнил с трудом" },
              { q: 4, label: "4", desc: "Хорошо усвоил" },
              { q: 5, label: "5", desc: "Помню безупречно" }
            ].map((item) => (
              <button
                id={`btn-sm2-rate-${card.id}-${item.q}`}
                key={item.q}
                onClick={() => onRateSM2(item.q)}
                type="button"
                className="flex flex-col items-center py-3 rounded-xl border border-[#052e16] hover:border-[#16a34a] bg-[#0b0f12] hover:bg-[#052e16]/30 transition-all duration-200 group active:scale-95"
              >
                <span className="text-xs font-bold text-gray-205 group-hover:text-[#4ade80] font-sans">
                  {item.label}
                </span>
                <span className="text-[8px] text-[#9ca3af] group-hover:text-white mt-1 font-sans text-center px-1">
                  {item.desc}
                </span>
              </button>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}
