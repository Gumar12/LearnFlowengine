"use client";

import React, { useState } from "react";
import {
  FillBlanksCard,
  FlashcardCard,
  ImageSlot,
  QualityBar,
  QuizCard,
  SpotFlawCard,
  TerminalPuzzleCard
} from "@/components/cards";

const examples = {
  flashcard: {
    question: "What is the key benefit of Docker multi-stage builds?",
    answer:
      "Build dependencies stay in an earlier stage while the final image receives only runtime artifacts, which reduces image size and attack surface."
  },
  terminal: {
    instruction: "Run a Redis container in detached mode on port 6379 and name it cache_redis.",
    puzzleBlocks: ["docker run", "-d", "-p 6379:6379", "--name cache_redis", "redis"],
    acceptedCommands: [
      "docker run -d -p 6379:6379 --name cache_redis redis",
      "docker run -p 6379:6379 -d --name cache_redis redis"
    ]
  },
  fillBlanks: {
    codeTemplate:
      'FROM node:18\nWORKDIR /app\nCOPY package*.json ./\nRUN [ 1 ]\nCOPY . .\nEXPOSE [ 2 ]\nCMD [ "node", "index.js" ]',
    answers: {
      "1": "npm install",
      "2": "3000"
    },
    explanation: "Install dependencies before copying the full app, then expose the port the Node process serves."
  },
  spotFlaw: {
    codeLines: [
      "const express = require('express');",
      "const app = express();",
      "app.get('/user', (req, res) => {",
      "  const query = 'SELECT * FROM users WHERE id = ' + req.query.id;",
      "  db.query(query, (err, result) => { res.send(result); });",
      "});"
    ],
    flawedLineIndex: 3,
    vulnerabilityName: "SQL Injection",
    explanation:
      "Concatenating req.query.id into the SQL query lets an attacker inject predicates or additional SQL. Use parameterized queries or an ORM."
  },
  quiz: {
    question: "Which HTTP response code should an API return for syntactically invalid JSON in the request body?",
    options: ["400 Bad Request", "401 Unauthorized", "422 Unprocessable Entity", "500 Internal Server Error"],
    correctIndex: 0,
    explanation: "400 Bad Request indicates the server cannot process the request because the client sent invalid syntax."
  }
};

export default function CardsPlaygroundPage() {
  const [lastRating, setLastRating] = useState<number | null>(null);

  return (
    <main className="lf-app px-4 py-8 text-[#f4f5f6]">
      <div className="mx-auto max-w-4xl space-y-8">
        <header>
          <p className="lf-micro-label">Card templates</p>
          <h1 className="mt-2 text-2xl font-bold text-white">Interactive Card Playground</h1>
          <p className="mt-2 text-sm text-[#9ca3af]">Task 3 card behavior examples.</p>
        </header>

        <section className="space-y-3">
          <h2 className="text-lg font-semibold text-white">Image Slot</h2>
          <div className="grid gap-4 md:grid-cols-2">
            <ImageSlot status="PENDING" prompt="Docker build pipeline" />
            <ImageSlot status="GENERATING" prompt="Terminal command training" />
            <ImageSlot
              status="READY"
              imageUrl="https://images.unsplash.com/photo-1629654297299-c8506221ca97?q=80&w=900&auto=format&fit=crop"
              prompt="Terminal command training"
            />
            <ImageSlot status="FAILED" prompt="Unavailable illustration" />
          </div>
        </section>

        <section className="space-y-3">
          <h2 className="text-lg font-semibold text-white">Flashcard</h2>
          <FlashcardCard {...examples.flashcard} resetKey="playground-flashcard" />
        </section>

        <section className="space-y-3">
          <h2 className="text-lg font-semibold text-white">Quiz</h2>
          <QuizCard {...examples.quiz} resetKey="playground-quiz" />
        </section>

        <section className="space-y-3">
          <h2 className="text-lg font-semibold text-white">Terminal Puzzle</h2>
          <TerminalPuzzleCard {...examples.terminal} resetKey="playground-terminal" />
        </section>

        <section className="space-y-3">
          <h2 className="text-lg font-semibold text-white">Fill Blanks</h2>
          <FillBlanksCard {...examples.fillBlanks} resetKey="playground-fill-blanks" />
        </section>

        <section className="space-y-3">
          <h2 className="text-lg font-semibold text-white">Spot Flaw</h2>
          <SpotFlawCard {...examples.spotFlaw} resetKey="playground-spot-flaw" />
        </section>

        <section className="space-y-3">
          <h2 className="text-lg font-semibold text-white">Quality Bar</h2>
          <QualityBar onRate={setLastRating} />
          <p className="text-sm text-[#9ca3af]">Last rating: {lastRating ?? "none"}</p>
        </section>
      </div>
    </main>
  );
}
