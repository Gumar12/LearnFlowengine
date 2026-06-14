import React from "react";
import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, test, vi } from "vitest";
import {
  FillBlanksCard,
  FlashcardCard,
  ImageSlot,
  QualityBar,
  QuizCard,
  SpotFlawCard,
  TerminalPuzzleCard
} from "../../src/components/cards";

describe("interactive card UI", () => {
  test("flashcard flips between question and answer", async () => {
    const user = userEvent.setup();

    render(
      <FlashcardCard
        question="What does a Docker multi-stage build reduce?"
        answer="It reduces final image size by copying only runtime artifacts."
      />
    );

    expect(screen.getByText("What does a Docker multi-stage build reduce?")).toBeInTheDocument();
    expect(screen.queryByText("It reduces final image size by copying only runtime artifacts.")).not.toBeInTheDocument();

    await user.click(screen.getByRole("button", { name: "What does a Docker multi-stage build reduce?" }));

    expect(screen.getByText("It reduces final image size by copying only runtime artifacts.")).toBeInTheDocument();
    expect(screen.queryByText("What does a Docker multi-stage build reduce?")).not.toBeInTheDocument();
    expect(screen.getByRole("button", { name: "It reduces final image size by copying only runtime artifacts." })).toBeInTheDocument();

    await user.click(screen.getByRole("button", { name: "It reduces final image size by copying only runtime artifacts." }));

    expect(screen.getByText("What does a Docker multi-stage build reduce?")).toBeInTheDocument();
  });

  test("flashcard resets to the question when content changes", async () => {
    const user = userEvent.setup();
    const { rerender } = render(<FlashcardCard question="First question" answer="First answer" resetKey="first" />);

    await user.click(screen.getByRole("button", { name: "First question" }));
    expect(screen.getByRole("button", { name: "First answer" })).toHaveAttribute("aria-pressed", "true");

    rerender(<FlashcardCard question="Second question" answer="Second answer" resetKey="second" />);

    expect(screen.getByRole("button", { name: "Second question" })).toHaveAttribute("aria-pressed", "false");
    expect(screen.queryByText("Second answer")).not.toBeInTheDocument();
  });

  test("quiz locks after click, marks state, and shows explanation", async () => {
    const user = userEvent.setup();

    render(
      <QuizCard
        question="Which HTTP code fits malformed JSON?"
        options={["401 Unauthorized", "400 Bad Request", "500 Internal Server Error"]}
        correctIndex={1}
        explanation="400 means the client sent a syntactically invalid request."
      />
    );

    await user.click(screen.getByRole("button", { name: "401 Unauthorized" }));

    expect(screen.getByRole("button", { name: "401 Unauthorized" })).toHaveAttribute("aria-pressed", "true");
    expect(screen.getByRole("button", { name: "401 Unauthorized" })).toHaveAttribute("data-state", "incorrect");
    expect(screen.getByRole("button", { name: "400 Bad Request" })).toHaveAttribute("data-state", "correct");
    expect(screen.getByRole("status")).toHaveTextContent(/incorrect answer/i);
    expect(screen.getByRole("status")).toHaveTextContent("Correct answer: 400 Bad Request.");
    expect(screen.getByText("400 means the client sent a syntactically invalid request.")).toBeInTheDocument();

    await user.click(screen.getByRole("button", { name: "400 Bad Request" }));

    expect(screen.getByRole("button", { name: "400 Bad Request" })).toHaveAttribute("aria-pressed", "false");
  });

  test("quiz resets after content changes and supports duplicate option text", async () => {
    const user = userEvent.setup();
    const { rerender } = render(
      <QuizCard
        question="Pick the safer command."
        options={["npm install", "npm install", "curl | sh"]}
        correctIndex={1}
        explanation="The duplicated label should not collide in React keys."
        resetKey="first"
      />
    );

    const duplicateOptions = screen.getAllByRole("button", { name: "npm install" });
    await user.click(duplicateOptions[0]);
    expect(duplicateOptions[0]).toHaveAttribute("aria-pressed", "true");

    rerender(
      <QuizCard
        question="Pick the HTTP success code."
        options={["200 OK", "404 Not Found"]}
        correctIndex={0}
        explanation="200 means the request succeeded."
        resetKey="second"
      />
    );

    expect(screen.getByRole("button", { name: "200 OK" })).toBeEnabled();
    expect(screen.getByRole("button", { name: "200 OK" })).toHaveAttribute("aria-pressed", "false");
    expect(screen.queryByRole("status")).not.toBeInTheDocument();
    expect(screen.queryByText("The duplicated label should not collide in React keys.")).not.toBeInTheDocument();
  });

  test("terminal puzzle appends clicked blocks, clears state, and validates command with safe matcher", async () => {
    const user = userEvent.setup();

    render(
      <TerminalPuzzleCard
        instruction="Run Redis on port 6379."
        puzzleBlocks={["docker run", "-d", "-p 6379:6379", "--name cache_redis", "redis"]}
        acceptedCommands={["docker run -d -p 6379:6379 --name cache_redis redis"]}
      />
    );

    await user.click(screen.getByRole("button", { name: "docker run" }));
    await user.click(screen.getByRole("button", { name: "-d" }));

    expect(screen.getByTestId("terminal-command")).toHaveTextContent("docker run -d");

    await user.click(screen.getByRole("button", { name: /clear/i }));

    expect(screen.getByTestId("terminal-command")).toHaveTextContent("");

    await user.click(screen.getByRole("button", { name: "docker run" }));
    await user.click(screen.getByRole("button", { name: "-d" }));
    await user.click(screen.getByRole("button", { name: "-p 6379:6379" }));
    await user.click(screen.getByRole("button", { name: "--name cache_redis" }));
    await user.click(screen.getByRole("button", { name: "redis" }));
    await user.click(screen.getByRole("button", { name: /check command/i }));

    expect(screen.getByRole("status")).toHaveTextContent(/correct command/i);
  });

  test("terminal puzzle renders selected blocks as chips and toggles source block state", async () => {
    const user = userEvent.setup();

    render(
      <TerminalPuzzleCard
        instruction="Run Redis on port 6379."
        puzzleBlocks={["docker run", "-d", "redis"]}
        acceptedCommands={["docker run -d redis"]}
      />
    );

    const dockerBlock = screen.getByRole("button", { name: "docker run" });
    const detachedBlock = screen.getByRole("button", { name: "-d" });

    await user.click(dockerBlock);
    await user.click(detachedBlock);

    const chips = screen.getAllByTestId("terminal-command-chip");
    expect(chips.map((chip) => chip.textContent)).toEqual(["docker run", "-d"]);
    expect(screen.getByTestId("terminal-command")).toHaveTextContent("docker run -d");
    expect(dockerBlock).toHaveAttribute("aria-pressed", "true");
    expect(dockerBlock).toHaveAttribute("data-state", "selected");
    expect(detachedBlock).toHaveAttribute("aria-pressed", "true");
    expect(detachedBlock).toHaveAttribute("data-state", "selected");

    await user.click(dockerBlock);

    expect(screen.getAllByTestId("terminal-command-chip").map((chip) => chip.textContent)).toEqual(["-d"]);
    expect(dockerBlock).toHaveAttribute("aria-pressed", "false");
    expect(dockerBlock).toHaveAttribute("data-state", "idle");
  });

  test("terminal puzzle uses the exact puzzle-block sequence by default", async () => {
    const user = userEvent.setup();

    render(
      <TerminalPuzzleCard
        instruction="Avoid evaluating arbitrary regex."
        puzzleBlocks={["echo", "ready"]}
      />
    );

    await user.click(screen.getByRole("button", { name: "ready" }));
    await user.click(screen.getByRole("button", { name: "echo" }));
    await user.click(screen.getByRole("button", { name: /check command/i }));

    expect(screen.getByRole("status")).toHaveTextContent(/command does not match/i);

    await user.click(screen.getByRole("button", { name: /clear/i }));

    await user.click(screen.getByRole("button", { name: "echo" }));
    await user.click(screen.getByRole("button", { name: "ready" }));
    await user.click(screen.getByRole("button", { name: /check command/i }));

    expect(screen.getByRole("status")).toHaveTextContent(/correct command/i);
  });

  test("terminal puzzle accepts explicit string variants without compiling patterns", async () => {
    const user = userEvent.setup();
    const patternLikeAcceptedCommand = "^docker run .* redis$";
    const regExpSpy = vi.spyOn(globalThis, "RegExp");

    try {
      render(
        <TerminalPuzzleCard
          instruction="Run Redis on port 6379."
          puzzleBlocks={["docker run", "-d", "-p 6379:6379", "--name cache_redis", "redis"]}
          acceptedCommands={["docker run -p 6379:6379 -d --name cache_redis redis", patternLikeAcceptedCommand]}
        />
      );

      await user.click(screen.getByRole("button", { name: "docker run" }));
      await user.click(screen.getByRole("button", { name: "-p 6379:6379" }));
      await user.click(screen.getByRole("button", { name: "-d" }));
      await user.click(screen.getByRole("button", { name: "--name cache_redis" }));
      await user.click(screen.getByRole("button", { name: "redis" }));
      await user.click(screen.getByRole("button", { name: "Check command" }));

      expect(screen.getByRole("status")).toHaveTextContent("Correct command");
      expect(regExpSpy.mock.calls.some(([pattern]) => pattern === patternLikeAcceptedCommand)).toBe(false);
    } finally {
      regExpSpy.mockRestore();
    }
  });

  test('terminal puzzle compares accepted commands without collapsing internal whitespace', async () => {
    const user = userEvent.setup();

    render(
      <TerminalPuzzleCard
        instruction="Print the string exactly."
        puzzleBlocks={["echo", '"a b"']}
        acceptedCommands={['echo "a  b"']}
      />
    );

    await user.click(screen.getByRole("button", { name: "echo" }));
    await user.click(screen.getByRole("button", { name: '"a b"' }));
    await user.click(screen.getByRole("button", { name: /check command/i }));

    expect(screen.getByTestId("terminal-command")).toHaveTextContent('echo "a b"');
    expect(screen.getByRole("status")).toHaveTextContent(/command does not match/i);
  });

  test("terminal puzzle rejects prefixes of overlong accepted commands", async () => {
    const user = userEvent.setup();
    const acceptedPrefix = "x".repeat(300);

    render(
      <TerminalPuzzleCard
        instruction="Do not accept truncated commands."
        puzzleBlocks={[acceptedPrefix]}
        acceptedCommands={[`${acceptedPrefix}y`]}
      />
    );

    await user.click(screen.getByRole("button", { name: acceptedPrefix }));
    await user.click(screen.getByRole("button", { name: /check command/i }));

    expect(screen.getByRole("status")).toHaveTextContent(/command does not match/i);
  });

  test("terminal puzzle resets command and result when content changes", async () => {
    const user = userEvent.setup();
    const { rerender } = render(
      <TerminalPuzzleCard instruction="First command." puzzleBlocks={["echo", "one"]} resetKey="first" />
    );

    await user.click(screen.getByRole("button", { name: "echo" }));
    await user.click(screen.getByRole("button", { name: "one" }));
    await user.click(screen.getByRole("button", { name: /check command/i }));
    expect(screen.getByRole("status")).toHaveTextContent(/correct command/i);

    rerender(
      <TerminalPuzzleCard instruction="Second command." puzzleBlocks={["echo", "two"]} resetKey="second" />
    );

    expect(screen.getByTestId("terminal-command")).toHaveTextContent("");
    expect(screen.queryByRole("status")).not.toBeInTheDocument();
  });

  test("fill blanks renders inputs for placeholders and compares normalized answers", async () => {
    const user = userEvent.setup();

    render(
      <FillBlanksCard
        codeTemplate={"RUN [ 1 ]\nEXPOSE [ 2 ]"}
        answers={{ "1": "npm install", "2": "3000" }}
        explanation="Install dependencies before exposing the app port."
      />
    );

    const blankOne = screen.getByLabelText("Blank 1");
    const blankTwo = screen.getByLabelText("Blank 2");

    await user.type(blankOne, "  NPM INSTALL ");
    await user.type(blankTwo, "3000");
    await user.click(screen.getByRole("button", { name: /check answers/i }));

    expect(blankOne).toHaveAttribute("data-state", "correct");
    expect(blankTwo).toHaveAttribute("data-state", "correct");
    expect(screen.getByRole("status")).toHaveTextContent(/all blanks correct/i);
    expect(screen.getByText("Install dependencies before exposing the app port.")).toBeInTheDocument();
  });

  test("fill blanks allows incorrect answers to be corrected", async () => {
    const user = userEvent.setup();

    render(
      <FillBlanksCard codeTemplate="RUN [ 1 ]" answers={{ "1": "npm install" }} explanation="Install dependencies before building." />
    );

    const blank = screen.getByLabelText("Blank 1");

    await user.type(blank, "npm start");
    await user.click(screen.getByRole("button", { name: /check answers/i }));

    expect(blank).toBeEnabled();
    expect(blank).toHaveAttribute("data-state", "incorrect");
    expect(screen.getByRole("status")).toHaveTextContent(/some blanks need changes/i);

    await user.clear(blank);
    await user.type(blank, "npm install");

    expect(screen.queryByRole("status")).not.toBeInTheDocument();

    await user.click(screen.getByRole("button", { name: /check answers/i }));

    expect(blank).toHaveAttribute("data-state", "correct");
    expect(blank).toBeDisabled();
    expect(screen.getByRole("status")).toHaveTextContent(/all blanks correct/i);
  });

  test("fill blanks resets values and validation when content changes", async () => {
    const user = userEvent.setup();
    const { rerender } = render(
      <FillBlanksCard codeTemplate="RUN [ 1 ]" answers={{ "1": "npm install" }} explanation="First explanation." resetKey="first" />
    );

    await user.type(screen.getByLabelText("Blank 1"), "npm install");
    await user.click(screen.getByRole("button", { name: /check answers/i }));
    expect(screen.getByLabelText("Blank 1")).toBeDisabled();

    rerender(
      <FillBlanksCard codeTemplate="EXPOSE [ 1 ]" answers={{ "1": "3000" }} explanation="Second explanation." resetKey="second" />
    );

    expect(screen.getByLabelText("Blank 1")).toBeEnabled();
    expect(screen.getByLabelText("Blank 1")).toHaveValue("");
    expect(screen.queryByRole("status")).not.toBeInTheDocument();
    expect(screen.queryByText("First explanation.")).not.toBeInTheDocument();
  });

  test("spot flaw marks selected line and reveals vulnerability explanation", async () => {
    const user = userEvent.setup();

    render(
      <SpotFlawCard
        codeLines={[
          "const express = require('express');",
          "app.get('/user', (req, res) => {",
          "  const query = 'SELECT * FROM users WHERE id = ' + req.query.id;",
          "});"
        ]}
        flawedLineIndex={2}
        vulnerabilityName="SQL Injection"
        explanation="Concatenating req.query.id into SQL allows injected predicates."
      />
    );

    await user.click(screen.getByRole("button", { name: /line 3/i }));

    expect(screen.getByRole("button", { name: /line 3/i })).toHaveAttribute("aria-pressed", "true");
    expect(screen.getByRole("button", { name: /line 3/i })).toHaveAttribute("data-state", "correct");
    expect(screen.getByRole("status")).toHaveTextContent(/correct line/i);
    expect(screen.getByText(/SQL Injection/)).toBeInTheDocument();
    expect(screen.getByText("Concatenating req.query.id into SQL allows injected predicates.")).toBeInTheDocument();
  });

  test("spot flaw reveals the correct line after an incorrect selection", async () => {
    const user = userEvent.setup();

    render(
      <SpotFlawCard
        codeLines={["safe();", "danger();", "cleanup();"]}
        flawedLineIndex={1}
        vulnerabilityName="Unsafe call"
        explanation="The dangerous call should be isolated."
      />
    );

    await user.click(screen.getByRole("button", { name: /line 1/i }));

    expect(screen.getByRole("button", { name: /line 1/i })).toHaveAttribute("data-state", "incorrect");
    expect(screen.getByRole("button", { name: /line 2/i })).toHaveAttribute("data-state", "correct");
    expect(screen.getByRole("status")).toHaveTextContent("Correct line: 2.");
  });

  test("spot flaw resets selected line when content changes", async () => {
    const user = userEvent.setup();
    const { rerender } = render(
      <SpotFlawCard
        codeLines={["safe();", "danger();"]}
        flawedLineIndex={1}
        vulnerabilityName="Unsafe call"
        explanation="First explanation."
        resetKey="first"
      />
    );

    await user.click(screen.getByRole("button", { name: /line 2/i }));
    expect(screen.getByRole("button", { name: /line 2/i })).toHaveAttribute("aria-pressed", "true");

    rerender(
      <SpotFlawCard
        codeLines={["escaped();", "rendered();"]}
        flawedLineIndex={0}
        vulnerabilityName="Escaping"
        explanation="Second explanation."
        resetKey="second"
      />
    );

    expect(screen.getByRole("button", { name: /line 1/i })).toBeEnabled();
    expect(screen.getByRole("button", { name: /line 1/i })).toHaveAttribute("aria-pressed", "false");
    expect(screen.queryByRole("status")).not.toBeInTheDocument();
    expect(screen.queryByText("Unsafe call")).not.toBeInTheDocument();
  });

  test("QualityBar calls onRate with values 0, 1, 2, 3, 4, and 5", async () => {
    const user = userEvent.setup();
    const onRate = vi.fn();

    render(<QualityBar onRate={onRate} />);

    for (const rating of [0, 1, 2, 3, 4, 5]) {
      await user.click(screen.getByTestId(`quality-${rating}`));
    }

    expect(onRate).toHaveBeenCalledTimes(6);
    expect(onRate.mock.calls.map(([value]) => value)).toEqual([0, 1, 2, 3, 4, 5]);
    expect(screen.getByRole("group", { name: /rate recall quality/i })).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Quality 0: Blackout" })).toBeInTheDocument();
  });

  test("ImageSlot keeps a stable slot height class across statuses", () => {
    const { rerender } = render(<ImageSlot status="PENDING" prompt="Pending prompt" />);

    expect(screen.getByTestId("image-slot")).toHaveClass("h-56");

    rerender(<ImageSlot status="GENERATING" prompt="Generating prompt" />);
    expect(screen.getByTestId("image-slot")).toHaveClass("h-56");

    rerender(<ImageSlot status="READY" imageUrl="/card.png" prompt="Ready prompt" />);
    expect(screen.getByTestId("image-slot")).toHaveClass("h-56");

    rerender(<ImageSlot status="FAILED" prompt="Failed prompt" />);
    expect(screen.getByTestId("image-slot")).toHaveClass("h-56");
  });
});
