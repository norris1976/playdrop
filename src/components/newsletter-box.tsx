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
    <section id="newsletter" className="ink-card p-5 sm:p-6">
      <p className="kicker">Friday letter</p>
      <h2 className="mt-2 font-serif text-3xl font-semibold leading-tight sm:text-4xl">
        Get next Friday&apos;s tiny game in your inbox.
      </h2>
      <p className="mt-3 max-w-md text-sm leading-relaxed text-ink-soft">
        One letter a week. The game, the seed, nothing else. No account on PLAYDROP.
      </p>
      {status === "done" ? (
        <p className="mt-5 border-2 border-ink bg-paper px-4 py-3 text-sm font-medium" role="status">
          {message}
        </p>
      ) : (
        <form onSubmit={onSubmit} className="mt-5 flex flex-col gap-3 sm:flex-row" noValidate>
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
            className="w-full border-2 border-ink bg-paper px-3 py-3 text-base outline-none"
          />
          <button className="btn shrink-0" type="submit">
            Notify me
          </button>
        </form>
      )}
      {status === "error" ? (
        <p className="mt-2 text-sm" role="alert">
          {message}
        </p>
      ) : null}
    </section>
  );
}
