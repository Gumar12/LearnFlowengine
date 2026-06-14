"use client";

import React from "react";
import { Images, Loader2 } from "lucide-react";

type ImageQueueButtonProps = {
  deckId: string;
  eligibleCount: number;
};

function getErrorMessage(body: unknown) {
  if (typeof body === "object" && body !== null) {
    const error = (body as { error?: unknown }).error;

    if (typeof error === "string") {
      return error;
    }

    if (
      typeof error === "object" &&
      error !== null &&
      typeof (error as { message?: unknown }).message === "string"
    ) {
      return (error as { message: string }).message;
    }
  }

  return "Could not queue image jobs.";
}

export function ImageQueueButton({ deckId, eligibleCount }: ImageQueueButtonProps) {
  const [status, setStatus] = React.useState<"idle" | "loading" | "success" | "error">("idle");
  const [message, setMessage] = React.useState<string | null>(null);
  const canQueue = eligibleCount > 0;

  async function queueImages() {
    setStatus("loading");
    setMessage(null);

    try {
      const response = await fetch(`/api/decks/${encodeURIComponent(deckId)}/images`, {
        method: "POST"
      });
      const body = (await response.json().catch(() => null)) as { queued?: unknown } | null;

      if (!response.ok) {
        setStatus("error");
        setMessage(getErrorMessage(body));
        return;
      }

      const queued = typeof body?.queued === "number" ? body.queued : 0;
      setStatus("success");
      setMessage(`Queued ${queued} image ${queued === 1 ? "job" : "jobs"}.`);
    } catch {
      setStatus("error");
      setMessage("Could not queue image jobs.");
    }
  }

  return (
    <div className="lf-panel-soft flex flex-col items-start gap-3 px-4 py-3 text-sm md:flex-row md:items-center md:justify-between">
      <div>
        <p className="lf-micro-label">Image queue</p>
        <p className="mt-1 text-xs text-[#9ca3af]">
          {canQueue ? `${eligibleCount} cards ready for image generation.` : "No image jobs ready."}
        </p>
      </div>
      <button
        type="button"
        className="lf-button-primary"
        disabled={!canQueue || status === "loading"}
        onClick={queueImages}
      >
        {status === "loading" ? <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" /> : <Images className="h-4 w-4" aria-hidden="true" />}
        {status === "loading" ? "Queueing images..." : "Queue image generation"}
      </button>
      {message ? (
        <p
          className={status === "error" ? "text-xs text-red-300" : "text-xs text-[#4ade80]"}
          role={status === "error" ? "alert" : "status"}
        >
          {message}
        </p>
      ) : null}
    </div>
  );
}
