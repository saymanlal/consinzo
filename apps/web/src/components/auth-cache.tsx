"use client";

import { useEffect } from "react";
import { useQueryClient } from "@tanstack/react-query";

const STORAGE_KEY = "consinzo:auth-me";
const QUERY_KEY = ["auth-me"];

/**
 * Remembers the signed-in account between visits. The last `/auth/me` answer is kept in
 * localStorage and shown at once on the next visit, so the header and profile render signed
 * in immediately while the real answer is fetched. It is display data only: every request
 * is still authorised by the session cookie, and signing out clears it.
 */
export function AuthCache() {
  const queryClient = useQueryClient();

  useEffect(() => {
    try {
      const raw = window.localStorage.getItem(STORAGE_KEY);
      if (raw && queryClient.getQueryData(QUERY_KEY) === undefined) {
        const cached = JSON.parse(raw) as { user?: unknown };
        // updatedAt 0 marks it stale, so the live answer always replaces it.
        if (cached?.user) queryClient.setQueryData(QUERY_KEY, cached, { updatedAt: 0 });
      }
    } catch {
      /* storage blocked or corrupt: fall back to the network answer */
    }

    return queryClient.getQueryCache().subscribe((event) => {
      if (event.type !== "updated" || event.action.type !== "success") return;
      if (event.query.queryKey[0] !== QUERY_KEY[0]) return;
      const data = event.query.state.data as { user?: unknown } | undefined;
      try {
        if (data?.user) window.localStorage.setItem(STORAGE_KEY, JSON.stringify(data));
        else window.localStorage.removeItem(STORAGE_KEY);
      } catch {
        /* quota or private mode */
      }
    });
  }, [queryClient]);

  return null;
}
