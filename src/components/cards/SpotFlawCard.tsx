"use client";

import React, { useState } from "react";
import { AlertTriangle, CheckCircle2, ShieldAlert } from "lucide-react";
import { checkSpotFlawAnswer } from "../../lib/cards/checkers";

type SpotFlawCardProps = {
  codeLines: string[];
  flawedLineIndex: number;
  vulnerabilityName: string;
  explanation: string;
  resetKey?: React.Key;
};

export function SpotFlawCard({ codeLines, flawedLineIndex, vulnerabilityName, explanation, resetKey }: SpotFlawCardProps) {
  const contentKey = resetKey ?? `${codeLines.join("\u001f")}\u001f${flawedLineIndex}\u001f${vulnerabilityName}\u001f${explanation}`;

  return (
    <SpotFlawCardContent
      key={contentKey}
      codeLines={codeLines}
      flawedLineIndex={flawedLineIndex}
      vulnerabilityName={vulnerabilityName}
      explanation={explanation}
    />
  );
}

function SpotFlawCardContent({ codeLines, flawedLineIndex, vulnerabilityName, explanation }: Omit<SpotFlawCardProps, "resetKey">) {
  const [selectedIndex, setSelectedIndex] = useState<number | null>(null);
  const resolved = selectedIndex !== null;
  const selectedCorrectly = checkSpotFlawAnswer({ selectedIndex, flawedLineIndex }).correct;

  return (
    <section className="rounded-2xl border border-[#052e16] bg-[#0b0f12] p-6 text-gray-100 shadow-xl md:p-8">
      <div className="mb-6 flex items-center justify-between">
        <span className="lf-tag">Spot The Flaw</span>
        <ShieldAlert className="h-4 w-4 text-gray-600" aria-hidden="true" />
      </div>
      <p className="mb-4 text-xs leading-relaxed text-[#9ca3af]">Select the vulnerable line.</p>
      <div className="overflow-hidden rounded-xl border border-[#052e16] bg-[#06080a] font-mono text-[11px] shadow-lg">
        <div className="flex items-center justify-between border-b border-[#052e16] bg-[#0b0f12]/70 px-5 py-2.5">
          <span className="text-[10px] text-gray-500">source_file.ts</span>
          <span className="h-2 w-2 rounded-full bg-red-400" aria-hidden="true" />
        </div>
        {codeLines.map((line, index) => {
          const selected = selectedIndex === index;
          const correct = checkSpotFlawAnswer({ selectedIndex: index, flawedLineIndex }).correct;
          const state = resolved ? (correct ? "correct" : selected ? "incorrect" : "idle") : "idle";

          return (
            <button
              type="button"
              key={`${line}-${index}`}
              aria-pressed={selected}
              aria-label={`Line ${index + 1}: ${line}`}
              data-state={state}
              disabled={resolved}
              onClick={() => setSelectedIndex(index)}
              className="grid w-full grid-cols-[3rem_1fr] px-3 py-2 text-left transition enabled:hover:bg-[#052e16]/40 data-[state=correct]:border-l-2 data-[state=correct]:border-[#16a34a] data-[state=correct]:bg-[#052e16]/70 data-[state=incorrect]:border-l-2 data-[state=incorrect]:border-red-500 data-[state=incorrect]:bg-red-950/40"
            >
              <span className="pr-3 text-right text-gray-600">{index + 1}</span>
              <span data-state={state} className="whitespace-pre text-gray-200 data-[state=correct]:text-[#4ade80]">
                {line}
              </span>
            </button>
          );
        })}
      </div>
      {resolved ? (
        <div role="status" aria-live="polite" className="mt-5 rounded-xl border border-[#16a34a]/20 bg-[#052e16]/15 p-5">
          <div className="mb-2 flex items-center gap-2 text-sm font-semibold">
            {selectedCorrectly ? (
              <CheckCircle2 className="h-4 w-4 text-[#4ade80]" aria-hidden="true" />
            ) : (
              <AlertTriangle className="h-4 w-4 text-red-500" aria-hidden="true" />
            )}
            <span>
              {selectedCorrectly ? "Correct line." : `Incorrect line. Correct line: ${flawedLineIndex + 1}.`} {vulnerabilityName}
            </span>
          </div>
          <p className="text-sm leading-6 text-[#9ca3af]">{explanation}</p>
        </div>
      ) : null}
    </section>
  );
}
