/* eslint-disable @next/next/no-img-element */
import React from "react";
import { ImageIcon, Loader2, TriangleAlert } from "lucide-react";

export type ImageSlotStatus = "PENDING" | "GENERATING" | "READY" | "FAILED";

type ImageSlotProps = {
  status: ImageSlotStatus;
  imageUrl?: string | null;
  imageError?: string | null;
  alt?: string;
  prompt?: string;
};

export function ImageSlot({ status, imageUrl, imageError, alt = "", prompt }: ImageSlotProps) {
  if (status === "READY" && imageUrl) {
    return (
      <figure className="group relative h-56 overflow-hidden rounded-xl border border-[#052e16] bg-[#0b0f12] shadow-xl" data-testid="image-slot">
        <img src={imageUrl} alt={alt || prompt || "Card illustration"} className="h-full w-full object-cover transition-transform duration-500 group-hover:scale-105" />
        {prompt ? (
          <figcaption className="absolute inset-x-0 bottom-0 bg-gradient-to-t from-[#06080a]/90 via-[#06080a]/55 to-transparent p-3 sm:p-4">
            <span className="flex w-fit max-w-full items-start gap-1.5 rounded-md border border-[#052e16] bg-[#06080a]/70 px-2.5 py-1.5 text-[10px] leading-4 text-[#9ca3af] shadow-lg backdrop-blur-sm">
              <ImageIcon className="mt-0.5 h-3.5 w-3.5 shrink-0 text-[#4ade80]" aria-hidden="true" />
              <span className="min-w-0 break-words">{prompt}</span>
            </span>
          </figcaption>
        ) : null}
      </figure>
    );
  }

  if (status === "FAILED") {
    return (
      <div className="flex h-56 items-center justify-center gap-2 rounded-xl border border-red-500/30 bg-red-950/20 px-4 text-center text-sm text-red-300" data-testid="image-slot">
        <TriangleAlert className="h-4 w-4" aria-hidden="true" />
        <span>{imageError || "Image unavailable"}</span>
      </div>
    );
  }

  return (
    <div className="flex h-56 animate-pulse flex-col items-center justify-center gap-3 rounded-xl border border-dashed border-[#052e16] bg-[#0b0f12]/70 text-sm text-[#9ca3af] shadow-inner" data-testid="image-slot">
      {status === "GENERATING" ? (
        <Loader2 className="h-5 w-5 animate-spin text-[#4ade80]" aria-hidden="true" />
      ) : (
        <ImageIcon className="h-5 w-5 text-[#16a34a]" aria-hidden="true" />
      )}
      <span>{status === "GENERATING" ? "Generating illustration" : "Illustration pending"}</span>
    </div>
  );
}
