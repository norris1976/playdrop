"use client";

import { useState } from "react";
import { type PostcardSpec, savePostcardImage, sharePostcardImage } from "@/lib/postcard";

export function PostcardActions({
  spec,
  shareText,
}: {
  spec: PostcardSpec;
  shareText?: string;
}) {
  const [note, setNote] = useState<string | null>(null);

  function flash(message: string) {
    setNote(message);
    window.setTimeout(() => setNote(null), 1600);
  }

  async function shareImage() {
    const result = await sharePostcardImage(spec, shareText);
    if (result === "saved") flash("Saved");
    else if (result === "copied") flash("Copied");
    else if (result === "failed") flash("Share blocked");
  }

  async function saveCard() {
    const result = await savePostcardImage(spec);
    if (result === "saved") flash("Saved");
    else if (result === "copied") flash("Copied");
    else flash("Save blocked");
  }

  return (
    <div className="flex min-h-11 flex-wrap items-center justify-center gap-2">
      <button type="button" className="btn btn-tiny btn-ghost" onClick={() => void shareImage()}>
        Share image
      </button>
      <button type="button" className="btn btn-tiny btn-ghost" onClick={() => void saveCard()}>
        Save card
      </button>
      <span className="min-w-12 text-xs font-semibold" role="status">
        {note ?? ""}
      </span>
    </div>
  );
}
