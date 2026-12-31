"use client";

import { useId, useSyncExternalStore } from "react";
import { THEME_KEY, type Theme } from "@/lib/theme";

const labels: Record<Theme, string> = { light: "Light", dark: "Dark", system: "System" };

const listeners = new Set<() => void>();

function subscribe(listener: () => void) {
  listeners.add(listener);
  return () => listeners.delete(listener);
}

// The theme on <html data-theme>, which only the head script and `pick` set, both to "light" or "dark".
function current(): Theme {
  return (document.documentElement.dataset.theme as Theme | undefined) ?? "system";
}

function pick(theme: Theme) {
  const root = document.documentElement;
  if (theme === "system") delete root.dataset.theme;
  else root.dataset.theme = theme;
  // localStorage throws when the browser blocks storage; the pick then lasts until the page reloads.
  try {
    if (theme === "system") localStorage.removeItem(THEME_KEY);
    else localStorage.setItem(THEME_KEY, theme);
  } catch {}
  for (const listener of listeners) listener();
}

/** The footer's Light / Dark / System choice of color mode. */
export function ThemePicker() {
  // The server can't know the pick, so no option is checked until the page hydrates.
  const theme = useSyncExternalStore<Theme | undefined>(subscribe, current, () => undefined);
  const id = useId();

  return (
    <div role="radiogroup" aria-labelledby={id} className="flex items-center gap-2">
      <span id={id}>Theme</span>
      <div className="flex rounded-md border border-muted/30 p-0.5">
        {(Object.keys(labels) as Theme[]).map((option) => (
          <label
            key={option}
            className="relative rounded px-2 py-0.5 hover:text-foreground has-checked:bg-foreground/10 has-checked:text-foreground"
          >
            <input
              type="radio"
              name="theme"
              value={option}
              checked={theme === option}
              onChange={() => pick(option)}
              // Spread over the whole option, so a click or a screen reader's focus lands on the radio itself.
              className="absolute inset-0 cursor-pointer appearance-none rounded focus-visible:outline-2 focus-visible:outline-foreground"
            />
            {labels[option]}
          </label>
        ))}
      </div>
    </div>
  );
}
