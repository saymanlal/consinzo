"use client";

import React from "react";
import NextLink from "next/link";
import { localizePath, type Locale } from "./config";
import { useLocale } from "./client";

type NextLinkProps = React.ComponentProps<typeof NextLink>;

/**
 * Drop-in replacement for `next/link` that keeps the visitor in their language:
 * `<Link href="/academy">` renders `/hi/academy` for a Hindi visitor and `/academy` for an
 * English one. Pass `locale` to link to a specific language (the language switcher does).
 */
const Link = React.forwardRef<HTMLAnchorElement, Omit<NextLinkProps, "locale"> & { locale?: Locale }>(
  function Link({ href, locale, ...rest }, ref) {
    const current = useLocale();
    const target = locale ?? current;
    const localized =
      typeof href === "string"
        ? localizePath(href, target)
        : href.pathname
          ? { ...href, pathname: localizePath(href.pathname, target) }
          : href;
    return <NextLink ref={ref} href={localized} {...rest} />;
  }
);

export default Link;
