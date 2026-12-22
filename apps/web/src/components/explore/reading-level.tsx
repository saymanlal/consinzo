"use client";

import React, { useEffect, useState } from "react";
import { Code2, Sparkles } from "lucide-react";
import { useI18n } from "@/i18n/client";

export type ReadingLevel = "simple" | "technical";

const STORAGE_KEY = "consinzo.explore.level.v1";

/** The reader's chosen level, remembered between the Ecosystems and Knowledge pages. */
export function useReadingLevel(): [ReadingLevel, (level: ReadingLevel) => void] {
  const [level, setLevel] = useState<ReadingLevel>("simple");

  useEffect(() => {
    try {
      if (localStorage.getItem(STORAGE_KEY) === "technical") setLevel("technical");
    } catch {
      // Storage can be blocked; the default level is fine.
    }
  }, []);

  function choose(next: ReadingLevel) {
    setLevel(next);
    try {
      localStorage.setItem(STORAGE_KEY, next);
    } catch {
      // Ignore storage errors
    }
  }

  return [level, choose];
}

export function ReadingLevelSwitch({
  level,
  onChange,
}: {
  level: ReadingLevel;
  onChange: (level: ReadingLevel) => void;
}) {
  const { t } = useI18n();
  return (
    <div className="cz-seg" role="group" aria-label={t("explore.level.label")}>
      <button type="button" aria-pressed={level === "simple"} onClick={() => onChange("simple")}>
        <span className="inline-flex items-center gap-1.5">
          <Sparkles className="h-3.5 w-3.5" />
          {t("explore.level.simple")}
        </span>
      </button>
      <button
        type="button"
        aria-pressed={level === "technical"}
        onClick={() => onChange("technical")}
      >
        <span className="inline-flex items-center gap-1.5">
          <Code2 className="h-3.5 w-3.5" />
          {t("explore.level.technical")}
        </span>
      </button>
    </div>
  );
}
