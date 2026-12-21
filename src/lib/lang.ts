/** The languages an entry can be written in, by BCP 47 code, with the English name the lists give each one. */
export const langs = {
  en: { name: "English" },
  fi: { name: "Finnish" },
} as const;

export type Lang = keyof typeof langs;

export const isLang = (v: unknown): v is Lang => typeof v === "string" && Object.hasOwn(langs, v);
