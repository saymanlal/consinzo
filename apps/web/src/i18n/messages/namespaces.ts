/**
 * Namespaces read only by Server Components. They are never sent to the browser, which
 * keeps long-form page copy out of the client payload. Move a namespace out of this list
 * the moment a Client Component needs it.
 */
export const SERVER_ONLY_NAMESPACES: ReadonlySet<string> = new Set(["meta", "home"]);
