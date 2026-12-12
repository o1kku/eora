import type { Metadata } from "next";
import { site } from "@/lib/site";

export const metadata: Metadata = {
  title: "Contact",
  description: "Email, GitHub and LinkedIn.",
  // Next merges metadata shallowly: alternates here replaces the layout's, so restate the feed link.
  alternates: { canonical: "/contact", types: { "application/rss+xml": [{ url: "/feed.xml", title: site.name }] } },
};

export default function Contact() {
  return (
    <main>
      <h1 className="text-3xl font-semibold tracking-tight">Contact</h1>
      <p className="mt-4 text-lg text-muted">Reach me by email, or find me on GitHub and LinkedIn.</p>
      <dl className="mt-10 space-y-6">
        {site.contact.map(({ label, href }) => (
          <div key={href}>
            <dt className="text-sm text-muted">{label}</dt>
            <dd>
              <a href={href} className="font-medium underline-offset-4 hover:text-accent hover:underline">
                {href.replace(/^(mailto:|https:\/\/(www\.)?)/, "")}
              </a>
            </dd>
          </div>
        ))}
      </dl>
    </main>
  );
}
