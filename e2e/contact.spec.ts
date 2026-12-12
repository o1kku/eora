import { expect, test } from "@playwright/test";

// The public contact details the site owner chose.
const details = [
  { label: "GitHub", text: "github.com/o1kku", href: "https://github.com/o1kku" },
  { label: "LinkedIn", text: "linkedin.com/in/ekman-oliver", href: "https://www.linkedin.com/in/ekman-oliver" },
  { label: "Email", text: "oliver.ekman@live.fi", href: "mailto:oliver.ekman@live.fi" },
];

test("/contact shows each detail with its label and link", async ({ page }) => {
  await page.goto("/contact");
  const main = page.getByRole("main");
  for (const { label, text, href } of details) {
    await expect(main.getByText(label, { exact: true })).toBeVisible();
    await expect(main.getByRole("link", { name: text, exact: true })).toHaveAttribute("href", href);
  }
});

test("/contact has its canonical URL and keeps the feed link", async ({ page }) => {
  await page.goto("/contact");
  await expect(page.locator('head link[rel="canonical"]')).toHaveAttribute("href", "https://eora.fi/contact");
  await expect(page.locator('head link[rel="alternate"][type="application/rss+xml"]')).toHaveAttribute(
    "href",
    "https://eora.fi/feed.xml",
  );
});
