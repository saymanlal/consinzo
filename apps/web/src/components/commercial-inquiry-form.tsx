"use client";

import React, { useState } from "react";
import { CheckCircle2, Send } from "lucide-react";

export type InquiryTypeOption =
  | "enterprise"
  | "institutional"
  | "ecosystem_partnership"
  | "talent"
  | "demo"
  | "research";

const FIELD =
  "cz-focus w-full rounded-xl border border-white/10 bg-white/[0.04] px-3.5 py-2.5 text-sm text-white placeholder:text-zinc-500 focus:border-cyan-400/60";

export function CommercialInquiryForm({
  defaultType = "enterprise",
  heading = "Start a conversation",
  subheading = "Submissions are stored directly for founder review. No automated spam.",
  ecosystemPlaceholder = "e.g., Ethereum, Solana, NEAR, Multi-chain",
}: {
  defaultType?: InquiryTypeOption;
  heading?: string;
  subheading?: string;
  ecosystemPlaceholder?: string;
}) {
  const [status, setStatus] = useState<"idle" | "sending" | "sent">("idle");
  const [error, setError] = useState<string | null>(null);

  async function onSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const form = e.currentTarget;
    const data = Object.fromEntries(new FormData(form).entries());
    setError(null);
    setStatus("sending");
    try {
      const res = await fetch("/api/v1/inquiries", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(data),
      });
      if (!res.ok) {
        const json = await res.json().catch(() => null);
        setError(
          json?.error?.code === "VALIDATION_ERROR"
            ? "Please check required fields: organization, contact name, valid email, and a message (10+ characters)."
            : (json?.error?.message ?? "Could not submit inquiry. Please try again.")
        );
        setStatus("idle");
        return;
      }
      form.reset();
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
        <h3 className="text-xl font-semibold text-white">Inquiry received</h3>
        <p className="text-sm leading-relaxed text-zinc-400">
          Your inquiry has been logged for Sayman Lal and the CONSINZO team. We will follow up at the
          email address you provided.
        </p>
        <button type="button" onClick={() => setStatus("idle")} className="cz-btn cz-btn-ghost mt-2">
          Submit another inquiry
        </button>
      </div>
    );
  }

  return (
    <form onSubmit={onSubmit} className="cz-card space-y-5 p-6 sm:p-8" noValidate={false}>
      <div>
        <h3 className="text-lg font-semibold text-white">{heading}</h3>
        <p className="mt-1 text-xs text-zinc-400">{subheading}</p>
      </div>

      <div className="grid gap-4 sm:grid-cols-2">
        <label className="block text-xs font-medium text-zinc-300">
          Inquiry Type
          <select name="inquiryType" defaultValue={defaultType} className={`${FIELD} mt-1.5 appearance-none`}>
            <option value="enterprise" className="bg-zinc-900">Enterprise Assessment &amp; Workspace</option>
            <option value="institutional" className="bg-zinc-900">University / Institutional Cohort</option>
            <option value="ecosystem_partnership" className="bg-zinc-900">Ecosystem Partnership</option>
            <option value="talent" className="bg-zinc-900">Talent &amp; Hiring</option>
            <option value="demo" className="bg-zinc-900">Book a Demonstration</option>
            <option value="research" className="bg-zinc-900">Technical Research</option>
          </select>
        </label>

        <label className="block text-xs font-medium text-zinc-300">
          Organization / Institution
          <input
            name="organizationName"
            required
            minLength={2}
            maxLength={120}
            placeholder="Organization name"
            className={`${FIELD} mt-1.5`}
          />
        </label>
      </div>

      <div className="grid gap-4 sm:grid-cols-2">
        <label className="block text-xs font-medium text-zinc-300">
          Your Name
          <input
            name="contactName"
            required
            minLength={2}
            maxLength={80}
            placeholder="Full name"
            className={`${FIELD} mt-1.5`}
          />
        </label>
        <label className="block text-xs font-medium text-zinc-300">
          Work / Institutional Email
          <input
            name="email"
            type="email"
            required
            maxLength={160}
            placeholder="you@organization.org"
            className={`${FIELD} mt-1.5`}
          />
        </label>
      </div>

      <div className="grid gap-4 sm:grid-cols-3">
        <label className="block text-xs font-medium text-zinc-300">
          Role / Title
          <input name="roleTitle" maxLength={80} placeholder="CTO, Faculty, DevRel" className={`${FIELD} mt-1.5`} />
        </label>
        <label className="block text-xs font-medium text-zinc-300">
          Ecosystem Focus
          <input
            name="ecosystemFocus"
            maxLength={120}
            placeholder={ecosystemPlaceholder}
            className={`${FIELD} mt-1.5`}
          />
        </label>
        <label className="block text-xs font-medium text-zinc-300">
          Team / Cohort Size
          <input name="teamSize" maxLength={40} placeholder="e.g., 10-50" className={`${FIELD} mt-1.5`} />
        </label>
      </div>

      <label className="block text-xs font-medium text-zinc-300">
        Requirements &amp; Timeline
        <textarea
          name="message"
          required
          minLength={10}
          maxLength={4000}
          rows={4}
          placeholder="Tell us about your engineering goals, assessment needs, or cohort timeline."
          className={`${FIELD} mt-1.5`}
        />
      </label>

      <input
        type="text"
        name="websiteHoneypot"
        tabIndex={-1}
        autoComplete="off"
        aria-hidden="true"
        className="hidden"
      />

      {error ? (
        <p role="alert" className="text-xs text-rose-400">
          {error}
        </p>
      ) : null}

      <button type="submit" disabled={status === "sending"} className="cz-btn cz-btn-primary">
        <Send className="h-4 w-4" />
        {status === "sending" ? "Submitting..." : "Submit Inquiry"}
      </button>
    </form>
  );
}
