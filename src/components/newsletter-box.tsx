"use client";

import { useState } from "react";
import { subscribeToDrop } from "@/lib/newsletter";

export function NewsletterBox() {
  const [email, setEmail] = useState("");
  const [status, setStatus] = useState<"idle" | "done" | "error">("idle");
  const [message, setMessage] = useState("");

  function onSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const result = subscribeToDrop(email);
    if (!result.ok) {
      setStatus("error");
      setMessage(result.reason);
      return;
    }
    setStatus("done");
    setMessage("See you Friday. This browser is holding your address for the drop list.");
  }

  return (
    <section id="newsletter" className="relative rounded-[24px] border-[3px] border-ink bg-lemon shadow-[0_8px_0_var(--color-ink)]">
      <span className="sticker absolute -top-3 right-5 z-10 -rotate-6 bg-paper">Every Friday</span>
      <div className="px-5 pb-4 pt-6 sm:px-6">
        <p className="kicker">Friday drop</p>
        <h2 className="mt-1 font-serif text-3xl leading-none sm:text-4xl">Get next Friday&apos;s tiny game.</h2>
        <p className="mt-2 max-w-md text-sm font-bold leading-relaxed">
          One letter a week. The game, the seed, nothing else.
        </p>
      </div>
      <div className="relative border-t-[3px] border-dashed border-ink px-5 py-4 sm:px-6">
        <span aria-hidden="true" className="absolute -left-3 top-0 h-6 w-6 -translate-y-1/2 rounded-full border-[3px] border-ink bg-butter" />
        <span aria-hidden="true" className="absolute -right-3 top-0 h-6 w-6 -translate-y-1/2 rounded-full border-[3px] border-ink bg-butter" />
        {status === "done" ? (
          <div className="grid place-items-center gap-3 py-4 text-center" role="status">
            <p className="stamp">✓ YOU&apos;RE ON THE LIST</p>
            <p className="max-w-xs text-sm font-extrabold">{message}</p>
          </div>
        ) : (
          <form onSubmit={onSubmit} className="flex flex-col gap-3" noValidate>
            <label className="sr-only" htmlFor="drop-email">
              Email address
            </label>
            <input
              id="drop-email"
              name="email"
              type="email"
              autoComplete="email"
              required
              value={email}
              onChange={(event) => {
                setEmail(event.target.value);
                if (status === "error") setStatus("idle");
              }}
              placeholder="you@domain.com"
              className="h-14 w-full rounded-2xl border-[3px] border-ink bg-paper px-3 text-base font-bold outline-none"
            />
            <button className="btn w-full" type="submit">
              COUNT ME IN →
            </button>
          </form>
        )}
        {status === "error" ? (
          <p className="mt-2 text-sm font-extrabold" role="alert">
            {message}
          </p>
        ) : null}
      </div>
    </section>
  );
}
