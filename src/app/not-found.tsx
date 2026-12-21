import type { Metadata } from "next";

export const metadata: Metadata = { title: "Page not found" };

// Next's built-in 404 sets its own body colors from the OS setting, which a picked theme can't override.
export default function NotFound() {
  return (
    <main>
      <h1 className="mb-10 text-3xl font-semibold tracking-tight">404</h1>
      <p className="text-muted">This page could not be found.</p>
    </main>
  );
}
