"use client";

import { useId, useRef, useState, type FormEvent } from "react";
import { enterCode } from "@/components/access-gate";
import type { CodeStatus } from "@/lib/access";

const problems: Record<Exclude<CodeStatus, "valid">, string> = {
  unknown: "That code doesn't work.",
  expired: "That code has expired.",
};

/** The footer's "Have an access code?" button and the dialog where a visitor types a code. */
export function AccessCodeDialog() {
  const dialog = useRef<HTMLDialogElement>(null);
  const form = useRef<HTMLFormElement>(null);
  const [problem, setProblem] = useState<keyof typeof problems>();
  const id = useId();

  async function submit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const status = await enterCode(String(new FormData(e.currentTarget).get("code")).trim());
    if (status === "valid") dialog.current?.close();
    else setProblem(status);
  }

  function reset() {
    form.current?.reset();
    setProblem(undefined);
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
        <form ref={form} onSubmit={submit}>
          <h2 id={`${id}-title`} className="font-semibold tracking-tight">
            Enter an access code
          </h2>
          <label htmlFor={`${id}-code`} className="mt-4 block text-sm text-muted">
            Access code
          </label>
          <input
            id={`${id}-code`}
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
            <button
              type="button"
              onClick={() => dialog.current?.close()}
              className="rounded-md px-3 py-1.5 text-muted hover:text-foreground"
            >
              Close
            </button>
            <button type="submit" className="rounded-md bg-foreground px-3 py-1.5 font-medium text-background">
              Unlock
            </button>
          </div>
        </form>
      </dialog>
    </>
  );
}
