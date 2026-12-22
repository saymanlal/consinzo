import type en from "./messages/en";

/** The English catalog is the source of truth: its shape defines every valid message key. */
export type Messages = typeof en;
export type Namespace = keyof Messages;

/** `"<namespace>.<key>"`, for example `"shell.nav.signIn"`. */
export type MessageKey = {
  [N in Namespace]: `${N}.${Extract<keyof Messages[N], string>}`;
}[Namespace];

/** A translated catalog. Namespaces and keys may be missing; English fills the gaps. */
export type LocaleMessages = { readonly [namespace: string]: Readonly<Record<string, string>> | undefined };
