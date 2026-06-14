import { useState } from "react";
import { ShieldAlert, AlertTriangle } from "lucide-react";
import { Card } from "../types";

interface SpotFlawTemplateProps {
  card: Card;
  showResolution: boolean;
  setShowResolution: (val: boolean) => void;
}

export default function SpotFlawTemplate({ card, showResolution, setShowResolution }: SpotFlawTemplateProps) {
  if (card.type !== "SPOT_FLAW") return null;
  const { code_lines, flawed_line_index, vulnerability_name, explanation } = card.content;
  const [clickedIdx, setClickedIdx] = useState<number | null>(null);

  const handleLineClick = (idx: number) => {
    if (showResolution) return;
    setClickedIdx(idx);
    setShowResolution(true);
  };

  return (
    <div id={`spot-flaw-${card.id}`} className="bg-dark-900 border border-emerald-950/20 rounded-2xl p-6 md:p-8 space-y-6 shadow-xl">
      <div className="flex items-center justify-between">
        <span className="px-2.5 py-1 rounded bg-brand-950/40 border border-brand-500/10 text-[9px] font-mono tracking-wider uppercase text-brand-400">
          Spot The Flaw
        </span>
        <ShieldAlert className="w-4 h-4 text-gray-600" />
      </div>

      <p className="text-xs text-gray-300 leading-relaxed font-sans">
        Найдите уязвимость в коде. Кликните непосредственно по строке кода, которая содержит критический баг или уязвимость безопасности.
      </p>

      {/* Editor Frame */}
      <div className="bg-dark-950 rounded-xl border border-emerald-950/40 overflow-hidden font-mono text-[11px] shadow-lg">
        <div className="flex items-center justify-between bg-dark-900/60 px-5 py-2.5 border-b border-emerald-950/30">
          <span className="text-[10px] text-gray-500 font-mono">source_file.yaml</span>
          <span className="w-2 h-2 rounded-full bg-red-400 animate-pulse"></span>
        </div>
        
        <div className="py-4 font-mono">
          {code_lines.map((line, idx) => {
            let lineStyle = "hover:bg-brand-950/30 text-gray-300 cursor-pointer";
            
            if (showResolution) {
              if (idx === flawed_line_index) {
                lineStyle = "bg-brand-950/70 text-brand-300 border-l-2 border-brand-500";
              } else if (idx === clickedIdx) {
                lineStyle = "bg-red-950/40 text-red-300 border-l-2 border-red-500 animate-shake";
              } else {
                lineStyle = "opacity-30 text-gray-500 cursor-not-allowed";
              }
            } else {
              // Hover state
              lineStyle += " hover:border-l-2 hover:border-brand-500/50 hover:pl-3.5 pl-4 transition-all";
            }

            return (
              <div
                id={`code-line-${card.id}-${idx}`}
                key={idx}
                onClick={() => handleLineClick(idx)}
                className={`flex items-start py-2 ${lineStyle}`}
              >
                <span className="w-8 text-gray-600 select-none text-[10px] text-right pr-3 pt-0.5">{idx + 1}</span>
                <span className="whitespace-pre flex-1 leading-relaxed text-[11px]">{line}</span>
              </div>
            );
          })}
        </div>
      </div>

      {showResolution && (
        <div id={`flaw-analysis-${card.id}`} className="bg-brand-950/15 border border-brand-500/20 rounded-xl p-5 space-y-3 animate-fadeIn">
          <div className="flex items-center gap-2">
            <span className="px-2 py-0.5 bg-red-950 text-red-400 border border-red-500/20 text-[9px] font-mono rounded uppercase font-bold tracking-wide">
              {vulnerability_name}
            </span>
            {clickedIdx === flawed_line_index ? (
              <span className="text-xs font-semibold text-brand-300 flex items-center gap-1.5 font-sans">
                <CheckMarkIcon /> Отличная уязвимость обнаружена!
              </span>
            ) : (
              <span className="text-xs font-semibold text-red-400 flex items-center gap-1.5 font-sans">
                <AlertTriangle className="w-3.5 h-3.5" /> Ошибка. Выбранная вами строка безопасна.
              </span>
            )}
          </div>
          <p className="text-xs leading-relaxed text-gray-400 font-sans">
            <strong className="text-gray-300">Анализ уязвимости: </strong>
            {explanation}
          </p>
        </div>
      )}
    </div>
  );
}

function CheckMarkIcon() {
  return (
    <svg className="w-3.5 h-3.5 text-brand-400" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2.5}>
      <path strokeLinecap="round" strokeLinejoin="round" d="M5 13l4 4L19 7" />
    </svg>
  );
}
