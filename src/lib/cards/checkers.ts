const MAX_TERMINAL_COMMAND_LENGTH = 300;

export type QuizCheckInput = {
  selectedIndex: number | null;
  correctIndex: number;
};

export type QuizCheckResult = {
  correct: boolean;
};

export type FillBlanksCheckInput = {
  blankKeys: string[];
  values: Record<string, string>;
  answers: Record<string, string>;
};

export type FillBlanksCheckResult = {
  allCorrect: boolean;
  blanks: Record<string, boolean>;
};

export type SpotFlawCheckInput = {
  selectedIndex: number | null;
  flawedLineIndex: number;
};

export type SpotFlawCheckResult = {
  correct: boolean;
};

export type TerminalPuzzleCheckInput = {
  puzzleBlocks: string[];
  selectedBlockIndexes: number[];
  acceptedCommands?: string[];
};

export type TerminalPuzzleCheckResult = {
  correct: boolean;
  command: string;
};

export function checkQuizAnswer({ selectedIndex, correctIndex }: QuizCheckInput): QuizCheckResult {
  return { correct: selectedIndex === correctIndex };
}

export function checkFillBlanksAnswer({ blankKeys, values, answers }: FillBlanksCheckInput): FillBlanksCheckResult {
  const blanks = blankKeys.reduce<Record<string, boolean>>((result, key) => {
    result[key] = normalizeBlankAnswer(values[key] ?? "") === normalizeBlankAnswer(answers[key] ?? "");
    return result;
  }, {});

  return {
    allCorrect: blankKeys.every((key) => blanks[key] === true),
    blanks
  };
}

export function checkSpotFlawAnswer({ selectedIndex, flawedLineIndex }: SpotFlawCheckInput): SpotFlawCheckResult {
  return { correct: selectedIndex === flawedLineIndex };
}

export function checkTerminalPuzzleAnswer({
  puzzleBlocks,
  selectedBlockIndexes,
  acceptedCommands
}: TerminalPuzzleCheckInput): TerminalPuzzleCheckResult {
  const selectedBlocks = selectedBlockIndexes.map((index) => puzzleBlocks[index] ?? "");
  const command = selectedBlocks.join(" ");

  if (!isAcceptableTerminalCommand(command)) {
    return { correct: false, command };
  }

  if (acceptedCommands && acceptedCommands.length > 0) {
    const acceptedCommandSet = new Set(acceptedCommands.filter(isAcceptableTerminalCommand));
    return { correct: acceptedCommandSet.has(command), command };
  }

  return {
    correct: selectedBlockIndexes.every((index, position) => index === position) && selectedBlockIndexes.length === puzzleBlocks.length,
    command
  };
}

export function buildTerminalCommand(puzzleBlocks: string[], selectedBlockIndexes: number[]): string {
  return selectedBlockIndexes.map((index) => puzzleBlocks[index] ?? "").join(" ");
}

export function isTerminalCommandWithinLimit(command: string): boolean {
  return command.length <= MAX_TERMINAL_COMMAND_LENGTH;
}

function normalizeBlankAnswer(value: string): string {
  return value.trim().toLowerCase();
}

function isAcceptableTerminalCommand(value: string): boolean {
  return value.trim() === value && value.length > 0 && value.length <= MAX_TERMINAL_COMMAND_LENGTH;
}
