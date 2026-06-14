import { describe, expect, test, vi } from "vitest";
import { readFileSync } from "node:fs";
import { join } from "node:path";

import {
  checkFillBlanksAnswer,
  checkQuizAnswer,
  checkSpotFlawAnswer,
  checkTerminalPuzzleAnswer
} from "../../src/lib/cards/checkers";

describe("card domain checkers", () => {
  test("checks quiz answers by selected and correct indexes", () => {
    expect(checkQuizAnswer({ selectedIndex: 1, correctIndex: 1 })).toEqual({ correct: true });
    expect(checkQuizAnswer({ selectedIndex: 0, correctIndex: 1 })).toEqual({ correct: false });
  });

  test("checks fill blanks with trimmed case-insensitive exact answers", () => {
    expect(
      checkFillBlanksAnswer({
        blankKeys: ["1", "2"],
        values: { "1": "  NPM INSTALL ", "2": "3000" },
        answers: { "1": "npm install", "2": "3000" }
      })
    ).toEqual({
      allCorrect: true,
      blanks: {
        "1": true,
        "2": true
      }
    });

    expect(
      checkFillBlanksAnswer({
        blankKeys: ["1"],
        values: { "1": "npm start" },
        answers: { "1": "npm install" }
      })
    ).toEqual({
      allCorrect: false,
      blanks: {
        "1": false
      }
    });
  });

  test("checks spot-the-flaw answers by selected and flawed line indexes", () => {
    expect(checkSpotFlawAnswer({ selectedIndex: 2, flawedLineIndex: 2 })).toEqual({ correct: true });
    expect(checkSpotFlawAnswer({ selectedIndex: 0, flawedLineIndex: 2 })).toEqual({ correct: false });
  });

  test("checks terminal puzzle answers with exact selected block sequence fallback", () => {
    expect(
      checkTerminalPuzzleAnswer({
        puzzleBlocks: ["echo", "ready"],
        selectedBlockIndexes: [0, 1]
      })
    ).toEqual({
      correct: true,
      command: "echo ready"
    });

    expect(
      checkTerminalPuzzleAnswer({
        puzzleBlocks: ["echo", "ready"],
        selectedBlockIndexes: [1, 0]
      })
    ).toEqual({
      correct: false,
      command: "ready echo"
    });
  });

  test("checks terminal puzzle accepted commands as exact strings only", () => {
    const patternLikeCommand = "^docker run .* redis$";
    const regExpSpy = vi.spyOn(globalThis, "RegExp");

    try {
      expect(
        checkTerminalPuzzleAnswer({
          puzzleBlocks: ["docker run", "-p 6379:6379", "-d", "--name cache_redis", "redis"],
          selectedBlockIndexes: [0, 1, 2, 3, 4],
          acceptedCommands: ["docker run -p 6379:6379 -d --name cache_redis redis", patternLikeCommand]
        })
      ).toEqual({
        correct: true,
        command: "docker run -p 6379:6379 -d --name cache_redis redis"
      });

      expect(
        checkTerminalPuzzleAnswer({
          puzzleBlocks: ["docker run", "-d", "redis"],
          selectedBlockIndexes: [0, 1, 2],
          acceptedCommands: [patternLikeCommand]
        })
      ).toEqual({
        correct: false,
        command: "docker run -d redis"
      });

      expect(regExpSpy.mock.calls.some(([pattern]) => pattern === patternLikeCommand)).toBe(false);
    } finally {
      regExpSpy.mockRestore();
    }
  });

  test("does not execute adversarial terminal puzzle strings", () => {
    const evalKey = "ev" + "al";
    const functionKey = "Fun" + "ction";
    const evalSpy = vi.spyOn(globalThis, evalKey as "eval");
    const functionSpy = vi.spyOn(globalThis, functionKey as "Function");
    const redosLikeBlock = "(a+)+$";

    try {
      expect(
        checkTerminalPuzzleAnswer({
          puzzleBlocks: ["echo", redosLikeBlock],
          selectedBlockIndexes: [0, 1],
          acceptedCommands: ["echo (a+)+$"]
        })
      ).toEqual({
        correct: true,
        command: "echo (a+)+$"
      });

      expect(evalSpy).not.toHaveBeenCalled();
      expect(functionSpy).not.toHaveBeenCalled();
    } finally {
      evalSpy.mockRestore();
      functionSpy.mockRestore();
    }
  });

  test("card checker and UI files avoid executable or pattern-based answer mechanisms", () => {
    const roots = [
      join(process.cwd(), "src", "lib", "cards"),
      join(process.cwd(), "src", "components", "cards")
    ];
    const forbidden = [
      "correct_" + "regex",
      "correct" + "Regex",
      "new " + "RegExp",
      "ev" + "al(",
      "Fun" + "ction(",
      "dangerouslySet" + "InnerHTML"
    ];
    const files = [
      join(roots[0], "checkers.ts"),
      join(roots[1], "QuizCard.tsx"),
      join(roots[1], "TerminalPuzzleCard.tsx"),
      join(roots[1], "FillBlanksCard.tsx"),
      join(roots[1], "SpotFlawCard.tsx")
    ];

    for (const file of files) {
      const source = readFileSync(file, "utf8");
      for (const token of forbidden) {
        expect(source).not.toContain(token);
      }
    }
  });
});
