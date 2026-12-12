"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useSyncExternalStore } from "react";

const links = [
  { href: "/", label: "Home" },
  { href: "/projects", label: "Projects" },
  { href: "/writing", label: "Writings" },
  // Nothing is at /contact yet, and a prefetch that 404s logs an error on every page.
  { href: "/contact", label: "Contact", prefetch: false },
];

// The bar's background and its shadow reach the window's edges, past the column the nav sits in:
// a border-image outset paints outside the box without making the page scroll sideways.
const background = "[border-image:linear-gradient(var(--background)_0_0)_fill_0//0_100vw]";
// Drawn in the text color, faded by its opacity, so it darkens the page in light mode and lightens it in dark mode.
const shadow = "after:[border-image:linear-gradient(var(--foreground),transparent)_fill_0//0_100vw]";

function subscribeToScroll(onScroll: () => void) {
  window.addEventListener("scroll", onScroll, { passive: true });
  return () => window.removeEventListener("scroll", onScroll);
}

/** "page" on the link to this page, "true" on the link to the section this page is in. */
function current(href: string, pathname: string) {
  if (pathname === href) return "page";
  if (pathname.startsWith(`${href}/`)) return "true";
}

/** The site's navigation bar. It stays at the top of the window, and casts a shadow once the page scrolls. */
export function SiteNav() {
  const pathname = usePathname();
  const scrolled = useSyncExternalStore(subscribeToScroll, () => window.scrollY > 0, () => false);

  return (
    <nav
      data-scrolled={scrolled || undefined}
      className={`sticky top-0 z-10 mb-8 flex gap-6 py-4 sm:gap-8 ${background} after:pointer-events-none after:absolute after:inset-x-0 after:top-full after:h-4 after:opacity-0 after:transition-opacity data-scrolled:after:opacity-7 ${shadow}`}
    >
      {links.map(({ href, label, prefetch }) => (
        <Link
          key={href}
          href={href}
          prefetch={prefetch}
          aria-current={current(href, pathname)}
          className="text-muted underline-offset-8 hover:text-foreground [&[aria-current]]:text-foreground [&[aria-current]]:underline"
        >
          {label}
        </Link>
      ))}
    </nav>
  );
}
