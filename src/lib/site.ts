import type { Lang } from "@/lib/lang";

export const site = {
  url: "https://eora.fi",
  name: "eora",
  description: "Writing and projects.",
  /** The language of the nav, the footer, the lists and every entry that sets no `lang`. */
  lang: "en" as const satisfies Lang,
  contact: [
    { label: "GitHub", href: "https://github.com/o1kku" },
    { label: "LinkedIn", href: "https://www.linkedin.com/in/ekman-oliver" },
    { label: "Email", href: "mailto:oliver.ekman@live.fi" },
  ],
};
