import React from "react";
import { Compass, type LucideIcon } from "lucide-react";
import type { MessageKey } from "@/i18n/types";

export interface LearnGuideStep {
  icon: LucideIcon;
  title: string;
  text: string;
}

/**
 * The "how this works" strip at the top of SolveDeck, Security Arena and Protocol Lab: a
 * handful of numbered steps that tell a newcomer where the task, the editor, the hints and
 * the solution are.
 *
 * It renders in both Server and Client Components, so it cannot read the translator itself:
 * the page passes translated text in. `title` is `t(LEARN_GUIDE_TITLE_KEY)` unless the page
 * has its own, and `stepLabel` is `(n) => t(LEARN_GUIDE_STEP_KEY, { number: n })`.
 */
export function LearnGuide({
  title = "How this works",
  stepLabel = (step) => `STEP ${step}`,
  steps,
}: {
  title?: string;
  stepLabel?: (step: number) => string;
  steps: readonly LearnGuideStep[];
}) {
  return (
    <section className="cz-guide" aria-label={title}>
      <h2 className="cz-guide-title">
        <Compass className="h-4 w-4 text-zinc-500" />
        {title}
      </h2>
      <ol className="cz-guide-steps">
        {steps.map((step, i) => (
          <li key={step.title} className="cz-guide-step">
            <span className="cz-guide-num" aria-hidden>
              <step.icon />
            </span>
            <div className="min-w-0">
              <span className="cz-guide-count">{stepLabel(i + 1)}</span>
              <h3>{step.title}</h3>
              <p>{step.text}</p>
            </div>
          </li>
        ))}
      </ol>
    </section>
  );
}

/** Catalog keys for the default heading and the "STEP n" counter. */
export const LEARN_GUIDE_TITLE_KEY: MessageKey = "academy.guide.title";
export const LEARN_GUIDE_STEP_KEY: MessageKey = "academy.guide.step";

/**
 * Wording shared by the pages, so the solution rule is stated the same way everywhere.
 * Pages translate it with `t(HINTS_STEP_KEY)` / `t(SOLUTION_STEP_KEY)`; the `*_TEXT`
 * constants are the same sentences in English.
 */
export const HINTS_STEP_KEY: MessageKey = "academy.guide.hintsStep";
export const SOLUTION_STEP_KEY: MessageKey = "academy.guide.solutionStep";
export const HINTS_STEP_TEXT =
  "Every challenge page has Hints. Reveal them one at a time, only as many as you need.";
export const SOLUTION_STEP_TEXT =
  "Pass a challenge to see its solution. Each one you solve yourself also earns one credit to unlock the solution of another challenge.";
