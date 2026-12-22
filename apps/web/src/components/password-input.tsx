"use client";

import React, { useState } from "react";
import { Eye, EyeOff } from "lucide-react";
import { useI18n } from "@/i18n/client";

export interface PasswordInputProps
  extends Omit<React.InputHTMLAttributes<HTMLInputElement>, "type"> {
  inputClassName?: string;
  surface?: "dark" | "auto";
}

/**
 * Accessible password input with an eye show/hide toggle and CapsLock detection.
 */
export function PasswordInput({
  inputClassName = "",
  className = "",
  surface = "dark",
  onKeyDown,
  onKeyUp,
  ...rest
}: PasswordInputProps) {
  const { t } = useI18n();
  const [visible, setVisible] = useState(false);
  const [capsLockOn, setCapsLockOn] = useState(false);

  function checkCaps(e: React.KeyboardEvent<HTMLInputElement>) {
    if (typeof e.getModifierState === "function") {
      setCapsLockOn(e.getModifierState("CapsLock"));
    }
  }

  return (
    <div className={className}>
      <div className="relative">
        <input
          {...rest}
          type={visible ? "text" : "password"}
          onKeyDown={(e) => {
            checkCaps(e);
            onKeyDown?.(e);
          }}
          onKeyUp={(e) => {
            checkCaps(e);
            onKeyUp?.(e);
          }}
          className={`${inputClassName} pr-10`}
        />
        <button
          type="button"
          onClick={() => setVisible((prev) => !prev)}
          aria-label={visible ? t("auth.password.hide") : t("auth.password.show")}
          aria-pressed={visible}
          title={visible ? t("auth.password.hide") : t("auth.password.show")}
          className={`cz-focus absolute inset-y-0 right-1.5 my-auto flex h-7 w-7 cursor-pointer items-center justify-center rounded-lg transition ${
            surface === "dark"
              ? "text-zinc-400 hover:bg-white/10 hover:text-white"
              : "text-zinc-500 hover:bg-zinc-200/60 hover:text-zinc-900 dark:text-zinc-400 dark:hover:bg-white/10 dark:hover:text-white"
          }`}
        >
          {visible ? <EyeOff className="h-4 w-4" aria-hidden /> : <Eye className="h-4 w-4" aria-hidden />}
        </button>
      </div>
      {capsLockOn && (
        <span
          role="status"
          className="mt-1 block text-[11px] font-medium text-amber-300"
        >
          {t("auth.password.capsLock")}
        </span>
      )}
    </div>
  );
}
