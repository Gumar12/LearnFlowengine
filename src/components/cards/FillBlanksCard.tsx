"use client";

import React, { useMemo, useState } from "react";
import { Binary, Info } from "lucide-react";
import { checkFillBlanksAnswer } from "../../lib/cards/checkers";

type FillBlanksCardProps = {
  codeTemplate: string;
  answers: Record<string, string>;
  explanation: string;
  resetKey?: React.Key;
};

type TemplatePart =
  | { type: "text"; value: string }
  | { type: "blank"; key: string };

function parseTemplate(template: string): TemplatePart[] {
  const parts: TemplatePart[] = [];
  const regex = /\[\s*(\d+)\s*\]/g;
  let lastIndex = 0;
  let match: RegExpExecArray | null;

  while ((match = regex.exec(template)) !== null) {
    if (match.index > lastIndex) {
      parts.push({ type: "text", value: template.slice(lastIndex, match.index) });
    }
    parts.push({ type: "blank", key: match[1] });
    lastIndex = regex.lastIndex;
  }

  if (lastIndex < template.length) {
    parts.push({ type: "text", value: template.slice(lastIndex) });
  }

  return parts;
}

export function FillBlanksCard({ codeTemplate, answers, explanation, resetKey }: FillBlanksCardProps) {
  const answersKey = useMemo(() => JSON.stringify(answers), [answers]);
  const contentKey = resetKey ?? `${codeTemplate}\u001f${answersKey}\u001f${explanation}`;

  return <FillBlanksCardContent key={contentKey} codeTemplate={codeTemplate} answers={answers} explanation={explanation} />;
}

function FillBlanksCardContent({ codeTemplate, answers, explanation }: Omit<FillBlanksCardProps, "resetKey">) {
  const [values, setValues] = useState<Record<string, string>>({});
  const [validated, setValidated] = useState(false);
  const parts = useMemo(() => parseTemplate(codeTemplate), [codeTemplate]);
  const blankKeys = useMemo(
    () => parts.filter((part): part is Extract<TemplatePart, { type: "blank" }> => part.type === "blank").map((part) => part.key),
    [parts]
  );
  const check = useMemo(() => checkFillBlanksAnswer({ blankKeys, values, answers }), [answers, blankKeys, values]);
  const allCorrect = check.allCorrect;
  const locked = validated && allCorrect;

  return (
    <section className="rounded-2xl border border-[#052e16] bg-[#0b0f12] p-6 text-gray-100 shadow-xl md:p-8">
      <div className="mb-6 flex items-center justify-between">
        <span className="lf-tag">Fill Blanks</span>
        <Binary className="h-4 w-4 text-gray-600" aria-hidden="true" />
      </div>
      <pre className="lf-code-frame overflow-x-auto whitespace-pre-wrap p-5 text-xs leading-8">
        {parts.map((part, index) => {
          if (part.type === "text") {
            return <span key={`${part.value}-${index}`} className="text-gray-300">{part.value}</span>;
          }

          const currentValue = values[part.key] ?? "";
          const isCorrect = check.blanks[part.key] === true;

          return (
            <input
              key={`${part.key}-${index}`}
              aria-label={`Blank ${part.key}`}
              data-state={validated ? (isCorrect ? "correct" : "incorrect") : "idle"}
              disabled={locked}
              value={currentValue}
              onChange={(event) => {
                setValues((current) => ({ ...current, [part.key]: event.target.value }));
                setValidated(false);
              }}
              className="mx-1 inline-block w-32 rounded border border-[#052e16] bg-[#0b0f12] px-2 py-1 text-center text-xs text-gray-100 outline-none transition focus:border-[#16a34a] data-[state=correct]:border-[#16a34a] data-[state=correct]:bg-[#052e16]/40 data-[state=correct]:text-[#4ade80] data-[state=incorrect]:border-red-500 data-[state=incorrect]:bg-red-950/20 data-[state=incorrect]:text-red-300"
            />
          );
        })}
      </pre>
      <button type="button" onClick={() => setValidated(true)} className="lf-button-primary mt-5">
        Check answers
      </button>
      {validated ? (
        <div
          role="status"
          aria-live="polite"
          className="mt-5 flex gap-3 rounded-xl border border-[#052e16] bg-[#06080a] p-5 text-xs leading-relaxed text-gray-400"
        >
          <Info className="mt-0.5 h-4 w-4 shrink-0 text-[#4ade80]" aria-hidden="true" />
          <p>
            <span className="font-bold text-gray-200">{allCorrect ? "All blanks correct." : "Some blanks need changes."}</span>{" "}
            {explanation}
          </p>
        </div>
      ) : null}
    </section>
  );
}
