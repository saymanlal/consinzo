"use client";

import { useMemo } from "react";
import {
  usePathname as useNextPathname,
  useRouter as useNextRouter,
  useSearchParams,
} from "next/navigation";
import { localizePath, splitLocale } from "./config";
import { useLocale } from "./client";

export { useSearchParams };

/** The current path without its locale prefix: `/hi/academy` → `/academy`. */
export function usePathname(): string {
  return splitLocale(useNextPathname() ?? "/").pathname;
}

/** `next/navigation`'s router, with `push`, `replace`, and `prefetch` kept in the current locale. */
export function useRouter(): ReturnType<typeof useNextRouter> {
  const router = useNextRouter();
  const locale = useLocale();
  return useMemo(
    () => ({
      ...router,
      push: (href, options) => router.push(localizePath(href, locale), options),
      replace: (href, options) => router.replace(localizePath(href, locale), options),
      prefetch: (href, options) => router.prefetch(localizePath(href, locale), options),
    }),
    [router, locale]
  );
}
