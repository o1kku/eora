import type { Metadata } from "next";
import { Geist, Geist_Mono } from "next/font/google";
import Link from "next/link";
import { AccessCodeDialog, RedeemCode } from "@/components/access-gate";
import { site } from "@/lib/site";
import "./globals.css";

const geistSans = Geist({
  variable: "--font-geist-sans",
  subsets: ["latin"],
});

const geistMono = Geist_Mono({
  variable: "--font-geist-mono",
  subsets: ["latin"],
});

export const metadata: Metadata = {
  metadataBase: new URL(site.url),
  title: { default: site.name, template: `%s · ${site.name}` },
  description: site.description,
  alternates: { types: { "application/rss+xml": [{ url: "/feed.xml", title: site.name }] } },
  openGraph: { type: "website", siteName: site.name },
  twitter: { card: "summary_large_image" },
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html
      lang="en"
      className={`${geistSans.variable} ${geistMono.variable} h-full antialiased`}
    >
      <body className="flex min-h-full flex-col bg-background font-sans text-foreground">
        <div className="mx-auto flex w-full max-w-2xl flex-1 flex-col px-6 py-10 sm:py-16">
          <nav className="mb-16 flex items-baseline gap-6 text-sm">
            <Link href="/" className="mr-auto font-semibold tracking-tight">
              eora
            </Link>
            <Link href="/writing" className="text-muted hover:text-foreground">
              Writings
            </Link>
            <Link href="/projects" className="text-muted hover:text-foreground">
              Projects
            </Link>
          </nav>
          {children}
        </div>
        <footer className="bg-footer">
          <div className="mx-auto flex max-w-2xl flex-wrap items-center justify-between gap-x-6 gap-y-2 px-6 py-8 text-sm text-muted">
            <div>
              <p>Oliver Ekman - eora.fi</p>
              <ul id="contact" aria-label="Contact" className="mt-2 flex flex-wrap gap-x-4 gap-y-1">
                {site.contact.map(({ label, href }) => (
                  <li key={href}>
                    <a href={href} className="hover:text-foreground hover:underline underline-offset-4">
                      {label}
                    </a>
                  </li>
                ))}
              </ul>
            </div>
            <AccessCodeDialog />
          </div>
        </footer>
        <RedeemCode />
      </body>
    </html>
  );
}
