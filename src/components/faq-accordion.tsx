"use client";

import { useState } from "react";

export function FaqAccordion({ items }: { items: { question: string; answer: string }[] }) {
  const [open, setOpen] = useState<number | null>(0);
  return (
    <div className="divide-y-2 divide-ink border-2 border-ink">
      {items.map((item, index) => {
        const expanded = open === index;
        return (
          <div key={item.question}>
            <h3>
              <button
                type="button"
                className="flex w-full items-center justify-between gap-4 px-4 py-3 text-left font-medium"
                aria-expanded={expanded}
                onClick={() => setOpen(expanded ? null : index)}
              >
                {item.question}
                <span aria-hidden="true">{expanded ? "–" : "+"}</span>
              </button>
            </h3>
            {expanded ? <p className="px-4 pb-4 text-sm leading-relaxed text-ink-soft">{item.answer}</p> : null}
          </div>
        );
      })}
    </div>
  );
}
