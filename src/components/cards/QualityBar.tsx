"use client";

import React from "react";

type QualityBarProps = {
  onRate: (quality: number) => void;
};

const labels = ["Blackout", "Hard", "Missed", "Slow", "Good", "Easy"];

export function QualityBar({ onRate }: QualityBarProps) {
  return (
    <div role="group" className="grid grid-cols-3 gap-2 sm:grid-cols-6" aria-label="Rate recall quality from 0 blackout to 5 easy">
      {labels.map((label, quality) => (
        <button
          type="button"
          key={quality}
          data-testid={`quality-${quality}`}
          aria-label={`Quality ${quality}: ${label}`}
          onClick={() => onRate(quality)}
          className="rounded-xl border border-[#052e16] bg-[#06080a] px-3 py-3 text-center text-sm text-gray-100 transition hover:border-[#16a34a] hover:bg-[#052e16]/35 active:scale-95"
        >
          <span className="block font-mono text-base font-bold text-[#4ade80]">{quality}</span>
          <span className="block text-xs text-[#9ca3af]">{label}</span>
        </button>
      ))}
    </div>
  );
}
