import React from "react";
import { Compass, type LucideIcon } from "lucide-react";

export interface LearnGuideStep {
  icon: LucideIcon;
  title: string;
  text: string;
}

/**
 * The "how this works" strip at the top of SolveDeck, Security Arena and Protocol Lab: a
 * handful of numbered steps that tell a newcomer where the task, the editor, the hints and
 * the solution are.
 */
export function LearnGuide({
  title = "How this works",
  steps,
}: {
  title?: string;
  steps: readonly LearnGuideStep[];
}) {
  return (
    <section className="cz-guide" aria-label={title}>
      <h2 className="cz-guide-title">
        <Compass className="h-4 w-4 text-violet-500" />
        {title}
      </h2>
      <ol className="cz-guide-steps">
        {steps.map((step, i) => (
          <li key={step.title} className="cz-guide-step">
            <span className="cz-guide-num" aria-hidden>
              <step.icon />
            </span>
            <div className="min-w-0">
              <span className="cz-guide-count">STEP {i + 1}</span>
              <h3>{step.title}</h3>
              <p>{step.text}</p>
            </div>
          </li>
        ))}
      </ol>
    </section>
  );
}

/** Wording shared by the pages, so the solution rule is stated the same way everywhere. */
export const HINTS_STEP_TEXT =
  "Every challenge page has Hints. Reveal them one at a time, only as many as you need.";
export const SOLUTION_STEP_TEXT =
  "Pass a challenge to see its solution. Each one you solve yourself also earns one credit to unlock the solution of another challenge.";
