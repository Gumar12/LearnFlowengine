import { useState, useMemo } from "react";
import { Binary, Info } from "lucide-react";
import { Card } from "../types";

interface FillBlanksTemplateProps {
  card: Card;
  showResolution: boolean;
  setShowResolution: (val: boolean) => void;
}

export default function FillBlanksTemplate({ card, showResolution, setShowResolution }: FillBlanksTemplateProps) {
  if (card.type !== "FILL_BLANKS") return null;
  const { code_template, answers, explanation } = card.content;

  const [userAnswers, setUserAnswers] = useState<Record<string, string>>({});
  const [validated, setValidated] = useState(false);

  const handleInputChange = (blankKey: string, value: string) => {
    if (showResolution) return;
    setUserAnswers((prev) => ({ ...prev, [blankKey]: value }));
  };

  const verifyAnswers = () => {
    setValidated(true);
    setShowResolution(true);
  };

  // Pre-parse the template based on regex
  const parsedTemplate = useMemo(() => {
    const parts: Array<{ type: "text" | "blank"; value?: string; key?: string }> = [];
    const regex = /\[\s*(\d+)\s*\]/g;
    let match;
    let lastIdx = 0;

    while ((match = regex.exec(code_template)) !== null) {
      const matchIdx = match.index;
      if (matchIdx > lastIdx) {
        parts.push({ type: "text", value: code_template.substring(lastIdx, matchIdx) });
      }
      parts.push({ type: "blank", key: match[1] });
      lastIdx = regex.lastIndex;
    }
    
    if (lastIdx < code_template.length) {
      parts.push({ type: "text", value: code_template.substring(lastIdx) });
    }
    return parts;
  }, [code_template]);

  return (
    <div id={`fill-blanks-${card.id}`} className="bg-dark-900 border border-emerald-950/20 rounded-2xl p-6 md:p-8 space-y-6 shadow-xl">
      <div className="flex items-center justify-between">
        <span className="px-2.5 py-1 rounded bg-brand-950/40 border border-brand-500/10 text-[9px] font-mono tracking-wider uppercase text-brand-400">
          Fill Blanks
        </span>
        <Binary className="w-4 h-4 text-gray-600" />
      </div>

      <p className="text-xs text-gray-300 leading-relaxed font-sans">
        Разберите код/конфиг файл и заполните пустые места правильными командами, ключами или портами.
      </p>

      {/* Code Editor Container */}
      <div className="bg-dark-950 rounded-xl border border-emerald-950/40 p-5 font-mono text-xs leading-relaxed text-gray-400 overflow-x-auto whitespace-pre">
        {parsedTemplate.map((part, i) => {
          if (part.type === "text") {
            return <span key={i} className="text-gray-300">{part.value}</span>;
          } else {
            const key = part.key || "";
            const val = userAnswers[key] || "";
            const expected = (answers[key] || "").trim().toLowerCase();
            const actual = val.trim().toLowerCase();
            const isCorrect = actual === expected;

            let borderClass = "border-emerald-950/50 focus:border-brand-500/80";
            if (validated) {
              borderClass = isCorrect 
                ? "border-brand-500 bg-brand-950/30 text-brand-300" 
                : "border-red-500 bg-red-950/20 text-red-300";
            }

            return (
              <input
                id={`blank-input-${card.id}-${key}`}
                key={i}
                type="text"
                value={val}
                onChange={(e) => handleInputChange(key, e.target.value)}
                disabled={validated}
                placeholder={`[ ${key} ]`}
                className={`inline-block w-28 px-2 py-0.5 mx-1 font-mono text-[11px] text-center bg-dark-900 rounded border focus:outline-none transition-all ${borderClass}`}
              />
            );
          }
        })}
      </div>

      {!showResolution ? (
        <button
          id={`btn-verify-blanks-${card.id}`}
          onClick={verifyAnswers}
          className="px-5 py-2.5 bg-brand-600 hover:bg-brand-500 text-white rounded-xl text-xs font-semibold tracking-wide transition-all active:scale-95"
        >
          Проверить синтаксис
        </button>
      ) : (
        <div id={`blanks-explanation-${card.id}`} className="bg-dark-950 border border-emerald-950/30 rounded-xl p-5 text-xs leading-relaxed text-gray-400 animate-fadeIn flex gap-3.5">
          <Info className="w-4.5 h-4.5 text-brand-400 shrink-0 mt-0.5" />
          <div>
            <span className="font-bold text-gray-300 font-sans">Детализация: </span>
            <span className="font-sans leading-relaxed">{explanation}</span>
          </div>
        </div>
      )}
    </div>
  );
}
