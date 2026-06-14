"use client";

import React, { useState } from "react";
import Link from "next/link";
import { AlertCircle, CheckCircle2, CloudLightning, FileText, Loader2, WandSparkles } from "lucide-react";

type LearningProfile = {
  topic: string;
  level: string;
  expert_prompt: string;
};

type GeneratedDeckSummary = {
  id: string;
  title: string;
};

type ProfileSource = {
  text: string;
  name: string;
  extension: string;
};

const maxUploadBytes = 20 * 1024 * 1024;
const maxGenerateSourceChars = 5000;

function errorMessageFromPayload(payload: unknown, fallback: string) {
  if (typeof payload === "object" && payload !== null) {
    const error = (payload as { error?: unknown }).error;

    if (typeof error === "string") {
      return error;
    }

    if (typeof error === "object" && error !== null) {
      const message = (error as { message?: unknown }).message;

      if (typeof message === "string" && message.trim()) {
        return message;
      }
    }
  }

  return fallback;
}

async function readJson(response: Response) {
  try {
    return await response.json();
  } catch {
    return null;
  }
}

export function NewDeckFlow() {
  const [file, setFile] = useState<File | null>(null);
  const [profile, setProfile] = useState<LearningProfile | null>(null);
  const [source, setSource] = useState("");
  const [deck, setDeck] = useState<GeneratedDeckSummary | null>(null);
  const [isProfiling, setIsProfiling] = useState(false);
  const [isGenerating, setIsGenerating] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const selectFile = (nextFile: File | null) => {
    setFile(nextFile);
    setProfile(null);
    setSource("");
    setDeck(null);
    setError(null);
  };

  const profileSource = async (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setError(null);
    setDeck(null);

    if (!file) {
      setError("Choose a source file before profiling.");
      return;
    }

    if (file.size > maxUploadBytes) {
      setError("Choose a source file up to 20 MB.");
      return;
    }

    setIsProfiling(true);

    try {
      const formData = new FormData();
      formData.append("file", file);

      const response = await fetch("/api/decks/profile", {
        method: "POST",
        body: formData
      });
      const payload = await readJson(response);

      if (!response.ok) {
        throw new Error(errorMessageFromPayload(payload, "Unable to profile this source."));
      }

      const nextProfile = (payload as { profile?: LearningProfile } | null)?.profile;
      const nextSource = (payload as { source?: ProfileSource } | null)?.source;

      if (!nextProfile) {
        throw new Error("Profile response did not include a profile.");
      }

      if (!nextSource?.text?.trim()) {
        throw new Error("Profile response did not include extracted source text.");
      }

      setProfile(nextProfile);
      setSource(nextSource.text.trim().slice(0, maxGenerateSourceChars));
    } catch (profileError) {
      setProfile(null);
      setSource("");
      setError(profileError instanceof Error ? profileError.message : "Unable to profile this source.");
    } finally {
      setIsProfiling(false);
    }
  };

  const generateDeck = async () => {
    setError(null);
    setDeck(null);

    if (!profile) {
      setError("Profile a source file before generating a deck.");
      return;
    }

    if (!source) {
      setError("Profile a source file with text before generating a deck.");
      return;
    }

    setIsGenerating(true);

    try {
      const body = {
        profile,
        source
      };

      const response = await fetch("/api/decks/generate", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(body)
      });
      const payload = await readJson(response);

      if (!response.ok) {
        throw new Error(errorMessageFromPayload(payload, "Unable to generate a deck."));
      }

      const nextDeck = (payload as { deck?: GeneratedDeckSummary } | null)?.deck;

      if (!nextDeck) {
        throw new Error("Generate response did not include a deck.");
      }

      setDeck(nextDeck);
    } catch (generateError) {
      setError(generateError instanceof Error ? generateError.message : "Unable to generate a deck.");
    } finally {
      setIsGenerating(false);
    }
  };

  return (
    <div className="mx-auto w-full max-w-3xl space-y-8">
      <header className="space-y-3 text-center">
        <div className="mx-auto inline-flex rounded-2xl border border-[#16a34a]/20 bg-[#052e16]/30 p-3 text-[#4ade80] shadow-inner">
          <PlusIcon />
        </div>
        <p className="lf-micro-label">New deck</p>
        <h1 className="text-3xl font-bold leading-tight text-white">Generate a study deck from source material</h1>
        <p className="mx-auto max-w-2xl text-sm leading-6 text-[#9ca3af]">
          Upload a source file, review the generated learning profile, then create the deck.
        </p>
      </header>

      {error ? (
        <div role="alert" className="flex gap-3 rounded-xl border border-red-500/30 bg-red-950/20 p-4 text-sm text-red-300">
          <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
          <span>{error}</span>
        </div>
      ) : null}

      <form onSubmit={profileSource} className="space-y-5">
        <label className="block text-sm font-semibold text-gray-200">
          <span className="lf-micro-label">Source file</span>
          <span className="mt-2 flex cursor-pointer flex-col items-center rounded-xl border-2 border-dashed border-[#052e16] bg-[#0b0f12]/50 p-8 text-center transition hover:border-[#16a34a]/50 hover:bg-[#0b0f12]">
            <CloudLightning className="h-9 w-9 text-[#16a34a]" aria-hidden="true" />
            <span className="mt-3 text-xs font-semibold text-gray-200">
              {file ? file.name : "Choose PDF, TXT, EPUB, JSON, or MD source"}
            </span>
            <span className="mt-1 text-[10px] text-[#9ca3af]">PDF, TXT, EPUB, JSON, and MD files up to 20 MB.</span>
            <input
              type="file"
              accept=".pdf,.txt,.epub,.json,.md,application/pdf,text/plain,application/epub+zip,application/json,text/markdown"
              onChange={(event) => selectFile(event.target.files?.[0] ?? null)}
              className="mt-5 block w-full text-xs text-[#9ca3af] file:mr-3 file:rounded-lg file:border file:border-[#052e16] file:bg-[#06080a] file:px-3 file:py-2 file:text-xs file:font-semibold file:text-[#4ade80]"
            />
          </span>
        </label>

        <div className="lf-panel-soft flex flex-col gap-4 p-4 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <p className="lf-micro-label">Profile pass</p>
            <p className="mt-1 text-xs leading-5 text-[#9ca3af]">Extract topic, level, and expert guidance before deck generation.</p>
          </div>
          <button
            type="submit"
            disabled={isProfiling}
            className="lf-button-primary shrink-0"
          >
            {isProfiling ? <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" /> : <FileText className="h-4 w-4" aria-hidden="true" />}
            {isProfiling ? "Profiling..." : "Profile source"}
          </button>
        </div>
      </form>

      {profile ? (
        <section className="lf-panel space-y-6 p-5 sm:p-6">
          <div>
            <p className="lf-micro-label">Profile result</p>
            <h2 className="mt-2 text-lg font-bold text-white">{profile.topic}</h2>
            <p className="mt-2 text-sm leading-6 text-[#9ca3af]">{profile.expert_prompt}</p>
          </div>

          <div className="grid gap-4 md:grid-cols-2">
            <div className="rounded-xl border border-[#052e16] bg-[#06080a] p-4">
              <h3 className="lf-micro-label">Topic</h3>
              <p className="mt-3 text-sm font-semibold text-gray-200">{profile.topic}</p>
            </div>
            <div className="rounded-xl border border-[#052e16] bg-[#06080a] p-4">
              <h3 className="lf-micro-label">Level</h3>
              <p className="mt-3 flex items-center gap-2 text-sm font-semibold capitalize text-gray-200">
                <CheckCircle2 className="h-3.5 w-3.5 shrink-0 text-[#4ade80]" aria-hidden="true" />
                {profile.level}
              </p>
            </div>
          </div>

          <div className="rounded-xl border border-[#052e16] bg-[#06080a] p-4">
            <h3 className="lf-micro-label">Expert prompt</h3>
            <p className="mt-3 text-sm leading-6 text-gray-300">{profile.expert_prompt}</p>
          </div>

          <button
            type="button"
            onClick={generateDeck}
            disabled={isGenerating}
            className="lf-button-primary w-full"
          >
            {isGenerating ? <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" /> : <WandSparkles className="h-4 w-4" aria-hidden="true" />}
            {isGenerating ? "Generating..." : "Generate deck"}
          </button>
        </section>
      ) : null}

      {deck ? (
        <section className="rounded-xl border border-[#16a34a]/30 bg-[#052e16]/30 p-5 shadow-2xl">
          <p className="lf-micro-label">Deck created</p>
          <h2 className="mt-2 text-xl font-bold text-white">{deck.title}</h2>
          <Link href={`/decks/${deck.id}`} className="lf-button-primary mt-4">
            Open {deck.title}
          </Link>
        </section>
      ) : null}
    </div>
  );
}

function PlusIcon() {
  return <WandSparkles className="h-6 w-6" aria-hidden="true" />;
}
