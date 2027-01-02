import { codes as listed, type Code } from "@/content/access";
import type { Kind } from "@/lib/content";

// `satisfies` keeps the literal types of the list; widen them so any valid list typechecks here.
const codes: readonly Code[] = listed;

/** SHA-256 of a code in lowercase hex, the form `codes` stores. Runs in the browser and in Node. */
export async function hashCode(code: string): Promise<string> {
  const digest = await crypto.subtle.digest("SHA-256", new TextEncoder().encode(code));
  return Array.from(new Uint8Array(digest), (b) => b.toString(16).padStart(2, "0")).join("");
}

export type CodeStatus = "unknown" | "expired" | "valid";

/** Whether a hash is one of `codes`, and if so whether that code works on `today` (YYYY-MM-DD, UTC). */
export function codeStatus(hash: string, today: string): CodeStatus {
  const code = codes.find((c) => c.hash === hash);
  if (code === undefined) return "unknown";
  return works(code.expires, today) ? "valid" : "expired";
}

/** What the entered code hashes unlock of a kind on `today` (YYYY-MM-DD, UTC): every entry, or the entries with these slugs. */
export function granted(kind: Kind, entered: readonly string[], today: string): "all" | string[] {
  const grants = codes
    .filter(({ hash, expires }) => entered.includes(hash) && works(expires, today))
    .map((code) => code.grants[kind] ?? []);
  return grants.includes("all") ? "all" : grants.flat();
}

/** Whether any of the entered code hashes unlocks a locked entry on `today` (YYYY-MM-DD, UTC). */
export function isUnlocked(entry: { kind: Kind; slug: string }, entered: readonly string[], today: string): boolean {
  const slugs = granted(entry.kind, entered, today);
  return slugs === "all" || slugs.includes(entry.slug);
}

function works(expires: string | undefined, today: string): boolean {
  return expires === undefined || today <= expires;
}
