"use client";

import { useState } from "react";

export function FaqAccordion({ items }: { items: { question: string; answer: string }[] }) {
  const [open, setOpen] = useState<number | null>(0);
  return (
    <div className="overflow-hidden rounded-[20px] border-[3px] border-ink shadow-[0_6px_0_var(--color-ink)]">
      {items.map((item, index) => {
        const expanded = open === index;
        return (
          <div key={item.question} className="border-b-[3px] border-ink last:border-b-0">
            <h3>
              <button
                type="button"
                className="flex min-h-11 w-full items-center justify-between gap-4 px-4 py-3 text-left font-extrabold"
                aria-expanded={expanded}
                onClick={() => setOpen(expanded ? null : index)}
              >
                {item.question}
                <span aria-hidden="true" className="font-serif text-xl">
                  {expanded ? "–" : "+"}
                </span>
              </button>
            </h3>
            <div className={`grid ${expanded ? "grid-rows-[1fr]" : "grid-rows-[0fr]"}`}>
              <div className="overflow-hidden">
                <p className="px-4 pb-4 text-sm font-bold leading-relaxed text-ink-soft">{item.answer}</p>
              </div>
            </div>
          </div>
        );
      })}
    </div>
  );
}
