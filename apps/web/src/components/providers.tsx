"use client";

import React, { useState } from "react";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { AuthCache } from "@/components/auth-cache";
import { CardFx } from "@/components/card-fx";
import { I18nProvider } from "@/i18n/client";
import type { Locale } from "@/i18n/config";
import type { LocaleMessages } from "@/i18n/types";
import { ThemeProvider } from "@/components/theme-provider";

export function AppProviders({
  locale,
  messages,
  fallback,
  children,
}: {
  locale: Locale;
  messages: LocaleMessages;
  fallback: LocaleMessages;
  children: React.ReactNode;
}) {
  const [queryClient] = useState(
    () =>
      new QueryClient({
        defaultOptions: {
          queries: {
            staleTime: 60_000,
            gcTime: 5 * 60_000,
            refetchOnWindowFocus: false,
            refetchOnReconnect: false,
            retry: 1,
          },
        },
      })
  );

  return (
    <I18nProvider locale={locale} messages={messages} fallback={fallback}>
      <QueryClientProvider client={queryClient}>
        <ThemeProvider>
          {children}
          <CardFx />
          <AuthCache />
        </ThemeProvider>
      </QueryClientProvider>
    </I18nProvider>
  );
}
