"use client";

import React, { useMemo, useState } from "react";
import { Check, RotateCcw, Terminal, XCircle } from "lucide-react";
import {
  checkTerminalPuzzleAnswer,
  isTerminalCommandWithinLimit
} from "../../lib/cards/checkers";

type TerminalPuzzleCardProps = {
  instruction: string;
  puzzleBlocks: string[];
  acceptedCommands?: string[];
  resetKey?: React.Key;
};

export function TerminalPuzzleCard({ instruction, puzzleBlocks, acceptedCommands, resetKey }: TerminalPuzzleCardProps) {
  const acceptedCommandsKey = acceptedCommands?.join("\u001f") ?? "";
  const contentKey = resetKey ?? `${instruction}\u001f${puzzleBlocks.join("\u001f")}\u001f${acceptedCommandsKey}`;

  return <TerminalPuzzleCardContent key={contentKey} instruction={instruction} puzzleBlocks={puzzleBlocks} acceptedCommands={acceptedCommands} />;
}

function TerminalPuzzleCardContent({
  instruction,
  puzzleBlocks,
  acceptedCommands
}: Pick<TerminalPuzzleCardProps, "instruction" | "puzzleBlocks" | "acceptedCommands">) {
  const [selectedBlockIndexes, setSelectedBlockIndexes] = useState<number[]>([]);
  const [result, setResult] = useState<"correct" | "incorrect" | null>(null);
  const commandBlocks = useMemo(() => selectedBlockIndexes.map((index) => puzzleBlocks[index]), [puzzleBlocks, selectedBlockIndexes]);

  const toggleBlock = (blockIndex: number) => {
    setResult(null);

    if (selectedBlockIndexes.includes(blockIndex)) {
      setSelectedBlockIndexes((current) => current.filter((index) => index !== blockIndex));
      return;
    }

    const nextCommand = [...commandBlocks, puzzleBlocks[blockIndex]].join(" ");
    if (isTerminalCommandWithinLimit(nextCommand)) {
      setSelectedBlockIndexes((current) => [...current, blockIndex]);
    }
  };

  const checkCommand = () => {
    const check = checkTerminalPuzzleAnswer({ puzzleBlocks, selectedBlockIndexes, acceptedCommands });
    setResult(check.correct ? "correct" : "incorrect");
  };

  const clearCommand = () => {
    setSelectedBlockIndexes([]);
    setResult(null);
  };

  return (
    <section className="rounded-xl border border-[#052e16] bg-[#0b0f12] p-6 text-gray-100 shadow-2xl md:p-8">
      <div className="mb-6 flex items-center justify-between">
        <span className="lf-tag">Terminal Puzzle</span>
        <Terminal className="h-4 w-4 text-[#16a34a]" aria-hidden="true" />
      </div>
      <p className="mb-5 text-xs font-medium leading-relaxed text-[#9ca3af]">{instruction}</p>
      <div className={`lf-code-frame overflow-hidden p-0 text-xs transition-all ${result === "incorrect" ? "animate-shake border-red-500/50" : ""}`}>
        <div className="flex items-center justify-between border-b border-[#052e16] px-5 py-3">
          <div className="lf-terminal-dots flex items-center gap-2">
            <span className="bg-[#ff5f56]" />
            <span className="bg-[#ffbd2e]" />
            <span className="bg-[#27c93f]" />
            <span className="ml-2 text-[10px] text-[#9ca3af]">sandbox@learnflow:~/lab</span>
          </div>
          <span className="text-[9px] text-[#16a34a]">zsh</span>
        </div>
        <div className="px-5 py-4">
          <div className="flex min-h-8 flex-wrap items-center gap-2">
            <span className="select-none font-bold text-[#16a34a]">learnflow:~$</span>
            <span data-testid="terminal-command" className="flex flex-wrap items-center gap-2 text-gray-100">
              {commandBlocks.map((block, index) => (
                <React.Fragment key={`${selectedBlockIndexes[index]}-${block}`}>
                  {index > 0 ? <span className="sr-only"> </span> : null}
                  <span
                    data-testid="terminal-command-chip"
                    className="animate-fadeIn rounded border border-[#16a34a]/20 bg-[#052e16]/30 px-2 py-1 text-[11px] text-[#4ade80]"
                  >
                    {block}
                  </span>
                </React.Fragment>
              ))}
            </span>
            {!result ? <span className="ml-0.5 h-4 w-1.5 animate-pulse bg-[#16a34a]" aria-hidden="true" /> : null}
          </div>
          {result ? (
            <div
              role="status"
              aria-live="polite"
              className={`mt-4 flex items-center gap-2 border-t border-[#052e16] pt-3 text-[10px] ${result === "correct" ? "text-[#4ade80]" : "text-red-400"}`}
            >
              {result === "correct" ? <Check className="h-3.5 w-3.5" aria-hidden="true" /> : <XCircle className="h-3.5 w-3.5" aria-hidden="true" />}
              {result === "correct" ? "Correct command" : "Command does not match"}
            </div>
          ) : null}
        </div>
      </div>
      <div className="mt-4 flex flex-wrap gap-2.5">
        {puzzleBlocks.map((block, index) => {
          const isSelected = selectedBlockIndexes.includes(index);

          return (
            <button
              type="button"
              key={`${block}-${index}`}
              onClick={() => toggleBlock(index)}
              aria-pressed={isSelected}
              data-state={isSelected ? "selected" : "idle"}
              className={`rounded-lg border px-3 py-2 font-mono text-xs transition-all duration-200 ${
                isSelected
                  ? "border-[#16a34a] bg-[#052e16]/35 text-[#4ade80] opacity-65"
                  : "border-[#052e16] bg-[#06080a] text-[#f4f5f6] hover:border-[#16a34a]/40 active:scale-95"
              }`}
            >
              {block}
            </button>
          );
        })}
      </div>
      <div className="mt-5 flex gap-3">
        <button type="button" onClick={checkCommand} className="lf-button-primary">
          Check command
        </button>
        <button
          type="button"
          onClick={clearCommand}
          className="lf-button-secondary"
        >
          <RotateCcw className="h-4 w-4" aria-hidden="true" />
          Clear
        </button>
      </div>
    </section>
  );
}
