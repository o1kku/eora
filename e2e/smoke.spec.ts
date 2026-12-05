import { expect, test } from "@playwright/test";

// Every public page: it loads, shows its heading, and logs no errors.
const pages: { path: string; h1: string; title: string }[] = [
  { path: "/", h1: "eora", title: "eora" },
  { path: "/writing", h1: "Writing", title: "Writing · eora" },
  { path: "/projects", h1: "Projects", title: "Projects · eora" },
  { path: "/writing/hello", h1: "Hello", title: "Hello · eora" },
];

for (const { path, h1, title } of pages) {
  test(`${path} renders`, async ({ page }) => {
    const errors: string[] = [];
    page.on("console", (m) => m.type() === "error" && errors.push(m.text()));
    page.on("pageerror", (e) => errors.push(e.message));

    const res = await page.goto(path);
    expect(res?.status()).toBe(200);
    await expect(page.getByRole("heading", { level: 1 })).toHaveText(h1);
    await expect(page).toHaveTitle(title);
    expect(errors).toEqual([]);
  });
}

test("a post is reachable from the writing list and the nav", async ({ page }) => {
  await page.goto("/");
  await page.getByRole("navigation").getByRole("link", { name: "Writing" }).click();
  await expect(page).toHaveURL("/writing");
  await page.getByRole("main").getByRole("link", { name: "Hello" }).click();
  await expect(page).toHaveURL("/writing/hello");
  await expect(page.getByRole("heading", { level: 1 })).toHaveText("Hello");
});

test("an unknown post is a 404", async ({ page }) => {
  const res = await page.goto("/writing/does-not-exist");
  expect(res?.status()).toBe(404);
});

test("the RSS feed lists posts and is linked from the head", async ({ page, request }) => {
  const res = await request.get("/feed.xml");
  expect(res.status()).toBe(200);
  expect(res.headers()["content-type"]).toContain("application/rss+xml");
  expect(await res.text()).toContain("<link>https://eora.fi/writing/hello</link>");

  await page.goto("/");
  await expect(page.locator('head link[rel="alternate"][type="application/rss+xml"]')).toHaveAttribute(
    "href",
    "https://eora.fi/feed.xml",
  );
});

test("robots.txt points crawlers at a sitemap that lists posts", async ({ request }) => {
  const robots = await request.get("/robots.txt");
  expect(robots.status()).toBe(200);
  expect(await robots.text()).toContain("Sitemap: https://eora.fi/sitemap.xml");

  const sitemap = await request.get("/sitemap.xml");
  expect(sitemap.status()).toBe(200);
  expect(await sitemap.text()).toContain("<loc>https://eora.fi/writing/hello</loc>");
});
