import { codes as listed, type Code } from "@/content/access";
import type { Kind } from "@/lib/content";

// `satisfies` keeps the literal types of the list; widen them so any valid list typechecks here.
const codes: readonly Code[] = listed;

/** SHA-256 of a code in lowercase hex, the form `codes` stores. Runs in the browser and in Node. */
export async function hashCode(code: string): Promise<string> {
  const digest = await crypto.subtle.digest("SHA-256", new TextEncoder().encode(code));
  return Array.from(new Uint8Array(digest), (b) => b.toString(16).padStart(2, "0")).join("");
}

/** Whether a hash is one of `codes`, expired or not. */
export function isCode(hash: string): boolean {
  return codes.some((c) => c.hash === hash);
}

/** Whether any of the entered code hashes unlocks a locked entry on `today` (YYYY-MM-DD, UTC). */
export function isUnlocked(entry: { kind: Kind; slug: string }, entered: readonly string[], today: string): boolean {
  return codes.some(({ hash, grants, expires }) => {
    const granted = grants[entry.kind];
    return (
      entered.includes(hash) &&
      (expires === undefined || today <= expires) &&
      (granted === "all" || !!granted?.includes(entry.slug))
    );
  });
}
