"use client";

import { useState } from "react";

export function ShareBar({
  text,
  onDownload,
  downloadLabel = "Postcard",
  tone = "paper",
}: {
  text: string;
  onDownload?: () => void;
  downloadLabel?: string;
  tone?: "paper" | "night";
}) {
  const [note, setNote] = useState<string | null>(null);
  const ghost = tone === "night" ? "btn btn-tiny btn-ghost" : "btn btn-tiny btn-ghost";

  async function copy() {
    try {
      await navigator.clipboard.writeText(text);
      setNote("Copied");
    } catch {
      setNote("Copy blocked");
    }
    window.setTimeout(() => setNote(null), 1600);
  }

  async function share() {
    try {
      if (navigator.share) {
        await navigator.share({ text });
        return;
      }
    } catch {
      return;
    }
    await copy();
  }

  return (
    <div className="flex flex-wrap items-center gap-2">
      <button type="button" className={ghost} onClick={() => void share()}>
        Share
      </button>
      <button type="button" className={ghost} onClick={() => void copy()}>
        Copy
      </button>
      {onDownload ? (
        <button type="button" className={ghost} onClick={onDownload}>
          {downloadLabel}
        </button>
      ) : null}
      {note ? (
        <span className="text-xs font-semibold" role="status">
          {note}
        </span>
      ) : null}
    </div>
  );
}
