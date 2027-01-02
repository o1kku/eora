/** A color mode the visitor can pick. "system" follows the OS setting; a visitor who never picked has it. */
export type Theme = "light" | "dark" | "system";

/** Where a picked "light" or "dark" is kept. Picking "system" removes it. */
export const THEME_KEY = "eora:theme";

/**
 * Runs in <head> before the first paint and puts a kept pick on <html data-theme>, so a reload never
 * flashes the wrong colors. Without the attribute, globals.css follows the OS setting.
 */
export const themeScript = `try{var t=localStorage.getItem(${JSON.stringify(THEME_KEY)});if(t==="light"||t==="dark")document.documentElement.dataset.theme=t}catch(e){}`;
