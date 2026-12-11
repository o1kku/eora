import type { Metadata } from "next";
import { Geist, Geist_Mono } from "next/font/google";
import Link from "next/link";
import { AccessCodeDialog } from "@/components/access-code-dialog";
import { RedeemCode } from "@/components/access-gate";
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
      <body className="min-h-full bg-background font-sans text-foreground">
        <div className="mx-auto max-w-2xl px-6 py-10 sm:py-16">
          <nav className="mb-16 flex items-baseline gap-6 text-sm">
            <Link href="/" className="mr-auto font-semibold tracking-tight">
              eora
            </Link>
            <Link href="/writing" className="text-muted hover:text-foreground">
              Writing
            </Link>
            <Link href="/projects" className="text-muted hover:text-foreground">
              Projects
            </Link>
          </nav>
          {children}
          <footer className="mt-16 text-sm">
            <AccessCodeDialog />
          </footer>
        </div>
        <RedeemCode />
      </body>
    </html>
  );
}
