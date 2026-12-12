"use client";

import Link from "next/link";
import { useEffect, useId, useRef, useSyncExternalStore, type ReactNode } from "react";
import { hashCode, isCode, isUnlocked } from "@/lib/access";
import type { Kind } from "@/lib/content";

const STORAGE_KEY = "eora:codes";

// Hashes of the codes this visitor entered. null until RedeemCode has handled the URL,
// so a gate shows neither the body nor the notice before it knows which one is right.
let entered: readonly string[] | null = null;
const listeners = new Set<() => void>();

function subscribe(listener: () => void) {
  listeners.add(listener);
  return () => listeners.delete(listener);
}

// localStorage throws when the browser blocks storage; the visitor then has no codes, or keeps one for this page load.
function readStorage(): string[] {
  try {
    const stored: unknown = JSON.parse(localStorage.getItem(STORAGE_KEY) ?? "[]");
    return Array.isArray(stored) ? stored.filter((h): h is string => typeof h === "string") : [];
  } catch {
    return [];
  }
}

function writeStorage(hashes: readonly string[]) {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(hashes));
  } catch {}
}

/** Keeps a `?code=` that is one of `codes` and removes it from the URL. Any other code is left alone. */
async function redeem() {
  const url = new URL(window.location.href);
  const code = url.searchParams.get("code");
  const hash = code === null ? undefined : await hashCode(code);
  let hashes = readStorage();
  if (hash !== undefined && isCode(hash)) {
    if (!hashes.includes(hash)) {
      hashes = [...hashes, hash];
      writeStorage(hashes);
    }
    url.searchParams.delete("code");
    window.history.replaceState(null, "", url);
  }
  entered = hashes;
  for (const listener of listeners) listener();
}

/** Handles a `?code=` link once per page load. The root layout renders it, so a code works on any page. */
export function RedeemCode() {
  useEffect(() => {
    void redeem();
  }, []);
  return null;
}

type Access = "unknown" | "denied" | "granted";

function accessTo(entry: { kind: Kind; slug: string }): Access {
  if (entered === null) return "unknown";
  return isUnlocked(entry, entered, new Date().toISOString().slice(0, 10)) ? "granted" : "denied";
}

/** The body of a locked entry, shown once the visitor's codes unlock it; otherwise a notice. */
export function AccessGate({ kind, slug, children }: { kind: Kind; slug: string; children: ReactNode }) {
  const access = useSyncExternalStore<Access>(subscribe, () => accessTo({ kind, slug }), () => "unknown");
  if (access === "granted") return children;
  if (access === "denied") return <NoAccess kind={kind} />;
  return null;
}

function NoAccess({ kind }: { kind: Kind }) {
  const dialog = useRef<HTMLDialogElement>(null);
  const goBack = useRef<HTMLAnchorElement>(null);
  const messageId = useId();
  useEffect(() => dialog.current?.showModal(), []);
  return (
    <dialog
      ref={dialog}
      aria-labelledby={messageId}
      // Escape goes back too: the body stays hidden, so a closed dialog would leave an empty page.
      // Preventing the close is not enough: Chrome ignores that until the visitor has interacted with the page.
      onCancel={(e) => {
        e.preventDefault();
        goBack.current?.click();
      }}
      className="not-prose m-auto max-w-sm rounded-lg border border-muted/30 bg-background p-6 text-foreground shadow-lg backdrop:bg-black/50"
    >
      <p id={messageId}>You don&apos;t have access to this site</p>
      <p className="mt-4">
        <Link
          ref={goBack}
          href={`/${kind}`}
          onNavigate={goBackInSite}
          className="font-medium text-accent underline underline-offset-4"
        >
          Go back
        </Link>
      </p>
    </dialog>
  );
}

// The Navigation API lists only this site's history entries, so back never leaves the site;
// without one (or without the API) the link goes to the kind's list.
function goBackInSite(e: { preventDefault: () => void }) {
  if ((window as { navigation?: { canGoBack: boolean } }).navigation?.canGoBack) {
    e.preventDefault();
    window.history.back();
  }
}
