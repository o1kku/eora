"use client";

import Link from "next/link";
import { useEffect, useId, useRef, useState, useSyncExternalStore, type FormEvent, type ReactNode } from "react";
import { codeStatus, granted, hashCode, isUnlocked, type CodeStatus } from "@/lib/access";
import type { Kind } from "@/lib/content";
import type { LockedEntry } from "@/lib/locked-entries";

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

function setEntered(hashes: readonly string[]) {
  entered = hashes;
  for (const listener of listeners) listener();
}

const today = () => new Date().toISOString().slice(0, 10);

/** Keeps a code that is one of `codes`, expired or not, and updates every gate. Returns the code's status. */
export async function enterCode(code: string): Promise<CodeStatus> {
  const hash = await hashCode(code);
  const status = codeStatus(hash, today());
  if (status === "unknown") return status;
  const hashes = readStorage();
  if (!hashes.includes(hash)) {
    hashes.push(hash);
    writeStorage(hashes);
  }
  setEntered(hashes);
  return status;
}

/** Forgets every code this visitor entered, so each locked entry locks again. Running it twice changes nothing. */
function forgetCodes() {
  writeStorage([]);
  setEntered([]);
}

/** Keeps a `?code=` that is one of `codes` and removes it from the URL. Any other code is left alone. */
async function redeem() {
  const url = new URL(window.location.href);
  const code = url.searchParams.get("code");
  if (code !== null && (await enterCode(code)) !== "unknown") {
    url.searchParams.delete("code");
    window.history.replaceState(null, "", url);
  } else {
    setEntered(readStorage());
  }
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
  return isUnlocked(entry, entered, today()) ? "granted" : "denied";
}

/** The body of a locked entry, shown once the visitor's codes unlock it; otherwise a notice. */
export function AccessGate({ kind, slug, children }: { kind: Kind; slug: string; children: ReactNode }) {
  const access = useSyncExternalStore<Access>(subscribe, () => accessTo({ kind, slug }), () => "unknown");
  if (access === "granted") return children;
  if (access === "denied") return <NoAccess kind={kind} />;
  return null;
}

/**
 * A padlock beside a locked entry in a list. It goes away once this visitor's codes unlock the entry,
 * so a lock always marks something they can't read.
 */
export function LockIcon({ kind, slug }: { kind: Kind; slug: string }) {
  const open = useSyncExternalStore(subscribe, () => accessTo({ kind, slug }) === "granted", () => false);
  if (open) return null;
  return (
    <svg
      role="img"
      aria-label="Locked"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth={2}
      strokeLinecap="round"
      strokeLinejoin="round"
      className="ml-1.5 inline-block size-[0.85em] align-[-0.05em] text-muted"
    >
      <rect x="4" y="11" width="16" height="10" rx="2" />
      <path d="M8 11V7a4 4 0 0 1 8 0v4" />
    </svg>
  );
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
        // A cancel from the nested code dialog bubbles here through React; it only closes that dialog.
        if (e.target !== e.currentTarget) return;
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
      <div className="mt-4 text-sm">
        <AccessCodeDialog />
      </div>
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

const problems: Record<Exclude<CodeStatus, "valid">, string> = {
  unknown: "That code doesn't work.",
  expired: "That code has expired.",
};

const allOf: Record<Kind, string> = { projects: "All projects", writing: "All writings" };

/** Links to what the codes open: one link to a kind's list when a code grants the whole kind, else one per entry. */
function unlockedLinks(lockedEntries: readonly LockedEntry[], hashes: readonly string[]) {
  return (Object.keys(allOf) as Kind[]).flatMap((kind) => {
    const opened = lockedEntries.filter((e) => e.kind === kind && isUnlocked(e, hashes, today()));
    if (opened.length > 0 && granted(kind, hashes, today()) === "all") return [{ href: `/${kind}`, label: allOf[kind] }];
    return opened.map(({ slug, title }) => ({ href: `/${kind}/${slug}`, label: title }));
  });
}

// Module-level, so React calls it when the element mounts and not again on every render.
const focusOnMount = (el: HTMLElement | null) => el?.focus();

const textButton = "rounded-md px-3 py-1.5 text-muted hover:text-foreground";
const primaryButton = "rounded-md bg-foreground px-3 py-1.5 font-medium text-background";

/**
 * The "Have an access code?" button and the dialog where a visitor types a code.
 * Given the site's locked entries (the footer does), the dialog lists what the visitor's codes open,
 * and lets them forget their codes.
 */
export function AccessCodeDialog({ lockedEntries = [] }: { lockedEntries?: readonly LockedEntry[] }) {
  const dialog = useRef<HTMLDialogElement>(null);
  const form = useRef<HTMLFormElement>(null);
  const [problem, setProblem] = useState<keyof typeof problems>();
  // The visitor asked for the form to type another code while their codes open something.
  const [adding, setAdding] = useState(false);
  const hashes = useSyncExternalStore(subscribe, () => entered, () => null);
  const id = useId();
  const links = hashes === null ? [] : unlockedLinks(lockedEntries, hashes);
  const held = hashes?.filter((h) => codeStatus(h, today()) === "valid").length ?? 0;
  const close = () => dialog.current?.close();

  async function submit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const status = await enterCode(String(new FormData(e.currentTarget).get("code")).trim());
    if (status !== "valid") return setProblem(status);
    // Stay open to show what the code opened. With nothing to show, the code has done its work.
    if (lockedEntries.some((entry) => accessTo(entry) === "granted")) reset();
    else close();
  }

  function reset() {
    form.current?.reset();
    setProblem(undefined);
    setAdding(false);
  }

  // Close first, so a page that locks again shows its notice alone and not under this dialog.
  function forget() {
    close();
    forgetCodes();
  }

  return (
    <>
      <button type="button" onClick={() => dialog.current?.showModal()} className="text-muted hover:text-foreground">
        Have an access code?
      </button>
      <dialog
        ref={dialog}
        aria-labelledby={`${id}-title`}
        onClose={reset}
        className="m-auto w-[calc(100%-2rem)] max-w-sm rounded-lg border border-muted/30 bg-background p-6 text-foreground shadow-lg backdrop:bg-black/50"
      >
        {links.length > 0 && !adding ? (
          <>
            {/* Focused when it replaces the form, so focus stays in the dialog and a screen reader reads the new view. */}
            <h2 id={`${id}-title`} ref={focusOnMount} tabIndex={-1} className="font-semibold tracking-tight focus:outline-none">
              Unlocked for you
            </h2>
            <ul className="mt-4 space-y-2">
              {links.map(({ href, label }) => (
                <li key={href}>
                  <Link href={href} onClick={close} className="font-medium text-accent underline underline-offset-4">
                    {label}
                  </Link>
                </li>
              ))}
            </ul>
            <div className="mt-6 flex flex-wrap items-center justify-between gap-2 text-sm">
              <button type="button" onClick={forget} className={`-ml-3 ${textButton}`}>
                {held > 1 ? "Forget codes" : "Forget code"}
              </button>
              <div className="flex gap-2">
                <button type="button" onClick={() => setAdding(true)} className={textButton}>
                  Add a code
                </button>
                <button type="button" onClick={close} className={primaryButton}>
                  Close
                </button>
              </div>
            </div>
          </>
        ) : (
          <form ref={form} onSubmit={submit}>
            <h2 id={`${id}-title`} className="font-semibold tracking-tight">
              Enter an access code
            </h2>
            <label htmlFor={`${id}-code`} className="mt-4 block text-sm text-muted">
              Access code
            </label>
            <input
              id={`${id}-code`}
              ref={focusOnMount}
              name="code"
              required
              autoComplete="off"
              autoCapitalize="none"
              autoCorrect="off"
              spellCheck={false}
              aria-invalid={problem !== undefined}
              aria-describedby={problem && `${id}-problem`}
              className="mt-1 w-full rounded-md border border-muted/30 bg-transparent px-3 py-2 font-mono focus:border-foreground focus:outline-none"
            />
            {problem && (
              <p id={`${id}-problem`} role="alert" className="mt-2 text-sm text-accent">
                {problems[problem]}
              </p>
            )}
            <div className="mt-6 flex justify-end gap-2 text-sm">
              <button type="button" onClick={close} className={textButton}>
                Close
              </button>
              <button type="submit" className={primaryButton}>
                Unlock
              </button>
            </div>
          </form>
        )}
      </dialog>
    </>
  );
}
