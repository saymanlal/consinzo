"use client";

import React, { useState } from "react";
import { Bug, CheckCircle2, Heart, Lightbulb, Send, Star } from "lucide-react";

const KINDS = [
  { id: "bug", label: "Something is broken", icon: Bug },
  { id: "idea", label: "An improvement idea", icon: Lightbulb },
  { id: "praise", label: "Something I like", icon: Heart },
] as const;
type Kind = (typeof KINDS)[number]["id"];

const RATING_WORDS = ["", "Poor", "Needs work", "Okay", "Good", "Excellent"];

const FIELD =
  "cz-focus w-full rounded-xl border border-white/10 bg-white/[0.04] px-3.5 py-2.5 text-sm text-white placeholder:text-zinc-500 focus:border-cyan-400/60";

export function FeedbackForm() {
  const [kind, setKind] = useState<Kind>("bug");
  const [rating, setRating] = useState(0);
  const [hoverRating, setHoverRating] = useState(0);
  const [status, setStatus] = useState<"idle" | "sending" | "sent">("idle");
  const [error, setError] = useState<string | null>(null);

  async function onSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    if (rating < 1) {
      setError("Pick a star rating first.");
      return;
    }
    const form = e.currentTarget;
    const data = Object.fromEntries(new FormData(form).entries());
    setError(null);
    setStatus("sending");
    try {
      const res = await fetch("/api/v1/feedback", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ ...data, kind, rating }),
      });
      if (!res.ok) {
        const json = await res.json().catch(() => null);
        setError(
          json?.error?.code === "VALIDATION_ERROR"
            ? "Write at least 10 characters, and check the email address if you gave one."
            : (json?.error?.message ?? "Could not send your report. Try again.")
        );
        setStatus("idle");
        return;
      }
      form.reset();
      setRating(0);
      setStatus("sent");
    } catch {
      setError("Network error. Check your connection and try again.");
      setStatus("idle");
    }
  }

  if (status === "sent") {
    return (
      <div role="status" className="cz-card flex flex-col items-start gap-3 p-8">
        <CheckCircle2 className="h-8 w-8 text-emerald-400" />
        <h2 className="text-xl font-semibold text-white">Thank you. We got it.</h2>
        <p className="text-sm leading-relaxed text-zinc-300">
          Your report is saved for the team. If you left an email, we may write back with
          questions.
        </p>
        <button type="button" onClick={() => setStatus("idle")} className="cz-btn cz-btn-ghost mt-2">
          Send another
        </button>
      </div>
    );
  }

  const shownRating = hoverRating || rating;

  return (
    <form onSubmit={onSubmit} className="cz-card space-y-7 p-6 sm:p-8" noValidate>
      <fieldset>
        <legend className="text-sm font-semibold text-white">What is this about?</legend>
        <div className="mt-3 grid gap-2 sm:grid-cols-3">
          {KINDS.map((k) => (
            <button
              key={k.id}
              type="button"
              aria-pressed={kind === k.id}
              onClick={() => setKind(k.id)}
              className={`cz-focus flex cursor-pointer items-center gap-2 rounded-xl border px-3.5 py-3 text-left text-sm font-medium transition ${
                kind === k.id
                  ? "border-cyan-400/70 bg-cyan-400/10 text-white"
                  : "border-white/10 bg-white/[0.03] text-zinc-300 hover:border-white/25 hover:text-white"
              }`}
            >
              <k.icon className="h-4 w-4 shrink-0 text-cyan-300" />
              {k.label}
            </button>
          ))}
        </div>
      </fieldset>

      <fieldset>
        <legend className="text-sm font-semibold text-white">How would you rate CONSINZO?</legend>
        <div className="mt-3 flex items-center gap-3">
          <div
            role="radiogroup"
            aria-label="Rating out of 5"
            className="flex gap-1"
            onPointerLeave={() => setHoverRating(0)}
          >
            {[1, 2, 3, 4, 5].map((n) => (
              <button
                key={n}
                type="button"
                role="radio"
                aria-checked={rating === n}
                aria-label={`${n} star${n === 1 ? "" : "s"}`}
                onClick={() => setRating(n)}
                onPointerEnter={() => setHoverRating(n)}
                className="cz-focus cz-star cursor-pointer rounded-lg p-1"
              >
                <Star
                  className={`h-8 w-8 transition ${
                    n <= shownRating
                      ? "fill-amber-300 text-amber-300 drop-shadow-[0_0_10px_rgba(252,211,77,0.7)]"
                      : "text-zinc-600"
                  }`}
                />
              </button>
            ))}
          </div>
          <span className="text-sm text-zinc-300" aria-live="polite">
            {RATING_WORDS[shownRating]}
          </span>
        </div>
      </fieldset>

      <div>
        <label htmlFor="fb-message" className="text-sm font-semibold text-white">
          {kind === "bug" ? "What happened?" : kind === "idea" ? "What should we improve?" : "What do you like?"}
        </label>
        <textarea
          id="fb-message"
          name="message"
          required
          minLength={10}
          maxLength={3500}
          rows={6}
          placeholder={
            kind === "bug"
              ? "What you did, what you expected, and what happened instead."
              : "Tell us in your own words."
          }
          className={`${FIELD} mt-2 resize-y`}
        />
      </div>

      <div className="grid gap-4 sm:grid-cols-2">
        <div>
          <label htmlFor="fb-page" className="text-sm font-semibold text-white">
            Which page? <span className="font-normal text-zinc-400">(optional)</span>
          </label>
          <input
            id="fb-page"
            name="page"
            maxLength={200}
            placeholder="For example: Leaderboard"
            className={`${FIELD} mt-2`}
          />
        </div>
        <div>
          <label htmlFor="fb-email" className="text-sm font-semibold text-white">
            Email <span className="font-normal text-zinc-400">(optional)</span>
          </label>
          <input
            id="fb-email"
            name="email"
            type="email"
            maxLength={160}
            autoComplete="email"
            placeholder="Only if you want a reply"
            className={`${FIELD} mt-2`}
          />
        </div>
      </div>

      {/* Honeypot: hidden from people, tempting to bots. */}
      <input type="text" name="company" tabIndex={-1} autoComplete="off" className="hidden" aria-hidden />

      {error ? (
        <p role="alert" className="text-sm text-rose-300">
          {error}
        </p>
      ) : null}

      <button type="submit" disabled={status === "sending"} className="cz-btn cz-btn-primary disabled:opacity-60">
        <Send className="h-4 w-4" />
        {status === "sending" ? "Sending…" : "Send report"}
      </button>
    </form>
  );
}
