import { NextResponse, type NextRequest } from "next/server";
import { createServerClient } from "@supabase/ssr";

/**
 * Keeps a signed-in visitor signed in.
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
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL ?? "";
  const anonKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY ?? "";
  const hasSession = request.cookies.getAll().some((c) => c.name.startsWith("sb-"));
  if (!hasSession || !url || !anonKey || url.includes("your-project-ref")) {
    return NextResponse.next();
  }

  let response = NextResponse.next({ request });
  const supabase = createServerClient(url, anonKey, {
    cookies: {
      getAll: () => request.cookies.getAll(),
      setAll(
        cookiesToSet: Array<{ name: string; value: string; options?: Record<string, unknown> }>
      ) {
        for (const { name, value } of cookiesToSet) request.cookies.set(name, value);
        response = NextResponse.next({ request });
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
    "/((?!_next/static|_next/image|favicon.ico|.*\\.(?:svg|png|jpg|jpeg|gif|webp|ico|css|js|map|txt|xml|woff2?)$).*)",
  ],
};
