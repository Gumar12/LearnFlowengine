import React from "react";
import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { beforeEach, describe, expect, test, vi } from "vitest";

import {
  checkFillBlanksAnswer,
  checkQuizAnswer,
  checkSpotFlawAnswer,
  checkTerminalPuzzleAnswer
} from "../../src/lib/cards/checkers";
import { FillBlanksCard, QuizCard, SpotFlawCard, TerminalPuzzleCard } from "../../src/components/cards";

vi.mock("../../src/lib/cards/checkers", () => ({
  buildTerminalCommand: vi.fn((puzzleBlocks: string[], selectedBlockIndexes: number[]) =>
    selectedBlockIndexes.map((index) => puzzleBlocks[index] ?? "").join(" ")
  ),
  checkFillBlanksAnswer: vi.fn(() => ({ allCorrect: true, blanks: { "1": true } })),
  checkQuizAnswer: vi.fn(() => ({ correct: true })),
  checkSpotFlawAnswer: vi.fn(() => ({ correct: true })),
  checkTerminalPuzzleAnswer: vi.fn(() => ({ correct: true, command: "echo ready" })),
  isTerminalCommandWithinLimit: vi.fn(() => true)
}));

describe("card UI checker delegation", () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  test("quiz calls the domain checker after selection", async () => {
    const user = userEvent.setup();
    render(<QuizCard question="Pick one." options={["A", "B"]} correctIndex={1} explanation="Because B." />);

    await user.click(screen.getByRole("button", { name: "A" }));

    expect(checkQuizAnswer).toHaveBeenCalledWith({ selectedIndex: 0, correctIndex: 1 });
  });

  test("terminal puzzle calls the domain checker when checking the command", async () => {
    const user = userEvent.setup();
    render(<TerminalPuzzleCard instruction="Echo ready." puzzleBlocks={["echo", "ready"]} acceptedCommands={["echo ready"]} />);

    await user.click(screen.getByRole("button", { name: "echo" }));
    await user.click(screen.getByRole("button", { name: "ready" }));
    await user.click(screen.getByRole("button", { name: /check command/i }));

    expect(checkTerminalPuzzleAnswer).toHaveBeenCalledWith({
      puzzleBlocks: ["echo", "ready"],
      selectedBlockIndexes: [0, 1],
      acceptedCommands: ["echo ready"]
    });
  });

  test("fill blanks calls the domain checker after validation", async () => {
    const user = userEvent.setup();
    render(<FillBlanksCard codeTemplate="RUN [ 1 ]" answers={{ "1": "npm install" }} explanation="Install dependencies." />);

    await user.type(screen.getByLabelText("Blank 1"), "npm install");
    await user.click(screen.getByRole("button", { name: /check answers/i }));

    expect(checkFillBlanksAnswer).toHaveBeenCalledWith({
      blankKeys: ["1"],
      values: { "1": "npm install" },
      answers: { "1": "npm install" }
    });
  });

  test("spot flaw calls the domain checker after line selection", async () => {
    const user = userEvent.setup();
    render(<SpotFlawCard codeLines={["safe();", "danger();"]} flawedLineIndex={1} vulnerabilityName="Unsafe call" explanation="Isolate it." />);

    await user.click(screen.getByRole("button", { name: /line 1/i }));

    expect(checkSpotFlawAnswer).toHaveBeenCalledWith({ selectedIndex: 0, flawedLineIndex: 1 });
  });
});
