import { NextResponse, type NextRequest } from "next/server";
import { createServerClient } from "@supabase/ssr";
import {
  DEFAULT_LOCALE,
  LOCALE_COOKIE,
  isLocale,
  isUnlocalizedPath,
  negotiateLocale,
  splitLocale,
  type Locale,
} from "@/i18n/config";

/**
 * Decides which language a request is served in.
 *
 * Every page lives under `app/[locale]/`. English is the default and keeps its bare URLs
 * (`/academy`), which are rewritten internally to `/en/academy`. Other languages are
 * addressed by prefix (`/hi/academy`).
 *
 * For a bare URL the visitor's saved choice wins, then the browser's `Accept-Language`;
 * either one sends them to the prefixed URL for that language. An explicit prefix is always
 * honoured as-is, so a shared `/es/…` link opens in Spanish for everyone.
 */
function resolveLocaleRouting(request: NextRequest): NextResponse | { rewrite: URL | null } {
  const { pathname } = request.nextUrl;
  if (isUnlocalizedPath(pathname)) return { rewrite: null };

  const { locale: prefix, pathname: bare } = splitLocale(pathname);

  if (prefix === DEFAULT_LOCALE) {
    // `/en/academy` is not a public URL: one canonical address per page.
    const url = request.nextUrl.clone();
    url.pathname = bare;
    return NextResponse.redirect(url, 308);
  }
  if (prefix) return { rewrite: null };

  const saved = request.cookies.get(LOCALE_COOKIE)?.value;
  const preferred: Locale = isLocale(saved)
    ? saved
    : (negotiateLocale(request.headers.get("accept-language")) ?? DEFAULT_LOCALE);

  const url = request.nextUrl.clone();
  url.pathname = `/${preferred}${bare === "/" ? "" : bare}`;
  if (preferred !== DEFAULT_LOCALE) {
    const response = NextResponse.redirect(url, 307);
    // The target depends on the visitor, so shared caches must not reuse it.
    response.headers.set("Vary", "Accept-Language, Cookie");
    response.headers.set("Cache-Control", "private, no-store");
    return response;
  }
  return { rewrite: url };
}

/**
 * Locale routing, then keeping a signed-in visitor signed in.
 *
 * A Supabase access token lasts about an hour. Pages rendered on the server can read the
 * session cookies but cannot write them, so a token refreshed during a page render was
 * thrown away, and the next request presented a refresh token that had already been used:
 * Supabase then ended the session and the visitor had to sign in again. Refreshing here,
 * before anything renders, lets the new tokens reach both the request and the browser.
 *
 * `getSession` only reads the cookie; it talks to Supabase solely when the access token has
 * expired, so a normal request pays nothing for this.
 */
export async function middleware(request: NextRequest) {
  const routing = resolveLocaleRouting(request);
  if (routing instanceof NextResponse) return routing;

  const forward = () =>
    routing.rewrite
      ? NextResponse.rewrite(routing.rewrite, { request })
      : NextResponse.next({ request });

  const url = process.env.NEXT_PUBLIC_SUPABASE_URL ?? "";
  const anonKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY ?? "";
  const hasSession = request.cookies.getAll().some((c) => c.name.startsWith("sb-"));
  if (!hasSession || !url || !anonKey || url.includes("your-project-ref")) {
    return forward();
  }

  let response = forward();
  const supabase = createServerClient(url, anonKey, {
    cookies: {
      getAll: () => request.cookies.getAll(),
      setAll(
        cookiesToSet: Array<{ name: string; value: string; options?: Record<string, unknown> }>
      ) {
        for (const { name, value } of cookiesToSet) request.cookies.set(name, value);
        response = forward();
        for (const { name, value, options } of cookiesToSet) {
          response.cookies.set(name, value, options);
        }
      },
    },
  });

  try {
    await supabase.auth.getSession();
  } catch {
    // Supabase unreachable: let the request through and try again on the next one.
  }
  return response;
}

export const config = {
  // Everything except build output and static files.
  matcher: [
    "/((?!_next/static|_next/image|favicon.ico|.*\\.(?:svg|png|jpg|jpeg|gif|webp|ico|css|js|map|txt|xml|webmanifest|woff2?)$).*)",
  ],
};
