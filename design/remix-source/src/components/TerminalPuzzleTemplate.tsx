import { useState } from "react";
import { Terminal, Check, XCircle, RotateCcw } from "lucide-react";
import { Card } from "../types";

interface TerminalPuzzleTemplateProps {
  card: Card;
  showResolution: boolean;
  setShowResolution: (val: boolean) => void;
}

export default function TerminalPuzzleTemplate({ card, showResolution, setShowResolution }: TerminalPuzzleTemplateProps) {
  if (card.type !== "TERMINAL_PUZZLE") return null;
  const { instruction, puzzle_blocks, correct_regex } = card.content;
  
  const [constructedCmd, setConstructedCmd] = useState<string[]>([]);
  const [validationResult, setValidationResult] = useState<"success" | "failed" | null>(null);
  const [isShaking, setIsShaking] = useState(false);

  const toggleBlock = (block: string) => {
    if (showResolution) return;
    setValidationResult(null);
    if (constructedCmd.includes(block)) {
      setConstructedCmd((prev) => prev.filter((b) => b !== block));
    } else {
      setConstructedCmd((prev) => [...prev, block]);
    }
  };

  const checkCommand = () => {
    const finalStr = constructedCmd.join(" ").trim();
    try {
      const regex = new RegExp(correct_regex);
      if (regex.test(finalStr)) {
        setValidationResult("success");
        setShowResolution(true);
      } else {
        triggerShake();
      }
    } catch (e) {
      // Fallback check if regex is broken or has escape conflicts
      if (finalStr.replace(/\s+/g, '') === puzzle_blocks.join("").replace(/\s+/g, '')) {
        setValidationResult("success");
        setShowResolution(true);
      } else {
        triggerShake();
      }
    }
  };

  const triggerShake = () => {
    setValidationResult("failed");
    setIsShaking(true);
    setTimeout(() => {
      setIsShaking(false);
    }, 4000); // clear after a brief period
  };

  const clearCommand = () => {
    setConstructedCmd([]);
    setValidationResult(null);
  };

  return (
    <div id={`terminal-puzzle-${card.id}`} className="bg-[#0b0f12] border border-[#052e16] rounded-xl p-6 md:p-8 space-y-6 shadow-2xl">
      <div className="flex items-center justify-between">
        <span className="text-[10px] font-mono uppercase tracking-widest text-[#4ade80] bg-[#052e16]/30 px-3 py-1 rounded-full border border-[#16a34a]/20">
          Terminal Puzzle
        </span>
        <Terminal className="w-4 h-4 text-[#16a34a]" />
      </div>

      <p className="text-xs text-[#9ca3af] leading-relaxed font-sans font-medium">
        {instruction}
      </p>

      {/* UNIX Terminal Shell Mockup */}
      <div 
        id={`terminal-shell-${card.id}`}
        className={`bg-[#06080a] rounded-xl border border-[#052e16] p-5 font-mono text-xs overflow-hidden transition-all ${isShaking ? 'animate-shake border-red-500/50' : ''}`}
      >
        <div className="flex items-center justify-between border-b border-[#052e16] pb-3 mb-4">
          <div className="flex items-center gap-2">
            <span className="w-3 h-3 rounded-full bg-[#ff5f56]"></span>
            <span className="w-3 h-3 rounded-full bg-[#ffbd2e]"></span>
            <span className="w-3 h-3 rounded-full bg-[#27c93f]"></span>
            <span className="text-[10px] text-[#9ca3af] font-mono ml-2">sandbox@learnflow:~/lab</span>
          </div>
          <span className="text-[9px] text-[#16a34a] font-mono">zsh</span>
        </div>

        <div className="text-gray-300 flex flex-wrap items-center gap-2 min-h-[2rem]">
          <span className="text-[#16a34a] font-bold select-none">learnflow:~$</span>
          {constructedCmd.map((block, i) => (
            <span 
              id={`cmd-part-${card.id}-${i}`}
              key={i} 
              className="bg-[#052e16]/30 text-[#4ade80] px-2 py-1 rounded border border-[#16a34a]/20 text-[11px] animate-fadeIn"
            >
              {block}
            </span>
          ))}
          {!showResolution && <span className="w-1.5 h-4 bg-[#16a34a] animate-pulse ml-0.5" />}
        </div>

        {validationResult && (
          <div 
            id={`terminal-result-${card.id}`}
            className={`mt-4 pt-3 border-t border-[#052e16] text-[10px] flex items-center gap-2 ${validationResult === "success" ? 'text-[#4ade80]' : 'text-red-400'}`}
          >
            {validationResult === "success" ? (
              <>
                <Check className="w-3.5 h-3.5 text-[#4ade80]" />
                <span>Конфигурация верна! Команда завершена успешно.</span>
              </>
            ) : (
              <>
                <XCircle className="w-3.5 h-3.5 text-red-400" />
                <span>Ошибочные ключи или неверный синтаксический порядок! Попробуйте снова.</span>
              </>
            )}
          </div>
        )}
      </div>

      {/* Clickable Code Puzzle Blocks */}
      <div className="flex flex-wrap gap-2.5 pt-1">
        {puzzle_blocks.map((block, i) => {
          const isAdded = constructedCmd.includes(block);
          return (
            <button
              id={`puzzle-block-${card.id}-${i}`}
              key={i}
              onClick={() => toggleBlock(block)}
              disabled={showResolution}
              className={`px-3 py-2 rounded-lg border font-mono text-xs transition-all duration-200 ${
                isAdded 
                  ? 'bg-[#052e16]/35 border-[#16a34a] text-[#4ade80] opacity-65' 
                  : 'bg-[#06080a] border-[#052e16] text-[#f4f5f6] hover:border-[#16a34a]/40 active:scale-95'
              }`}
            >
              {block}
            </button>
          );
        })}
      </div>

      {/* Control Actions */}
      {!showResolution && (
        <div className="flex items-center gap-3 pt-2">
          <button 
            id={`btn-exec-${card.id}`}
            onClick={checkCommand}
            className="px-5 py-3 bg-[#16a34a] hover:bg-[#16a34a]/90 text-white rounded-xl text-xs font-semibold tracking-wide transition-all select-none active:scale-95"
          >
            Выполнить команду
          </button>
          <button 
            id={`btn-reset-${card.id}`}
            onClick={clearCommand}
            className="px-4 py-3 bg-[#0b0f12] hover:bg-[#0b0f12]/80 border border-[#052e16] text-[#9ca3af] hover:text-[#f4f5f6] rounded-xl text-xs font-medium transition-all select-none flex items-center gap-1.5 active:scale-95"
          >
            <RotateCcw className="w-3.5 h-3.5" />
            Сбросить
          </button>
        </div>
      )}
    </div>
  );
}
