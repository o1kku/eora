import { expect, test } from "@playwright/test";

// Every public page: it loads, shows its heading, and logs no errors.
const pages: { path: string; h1: string; title: string }[] = [
  { path: "/", h1: "eora", title: "eora" },
  { path: "/writing", h1: "Writings", title: "Writings · eora" },
  { path: "/projects", h1: "Projects", title: "Projects · eora" },
  { path: "/contact", h1: "Contact", title: "Contact · eora" },
  { path: "/writing/hello", h1: "Hello", title: "Hello · eora" },
  { path: "/projects/example", h1: "Example project", title: "Example project · eora" },
];

// One entry of each kind: the nav link to its list, and its own page.
const entries = [
  { list: "Writings", path: "/writing/hello", title: "Hello" },
  { list: "Projects", path: "/projects/example", title: "Example project" },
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

for (const { list, path, title } of entries) {
  test(`${path} is reachable from its list and the nav`, async ({ page }) => {
    await page.goto("/");
    await page.getByRole("navigation").getByRole("link", { name: list }).click();
    await expect(page).toHaveURL(path.slice(0, path.lastIndexOf("/")));
    await page.getByRole("main").getByRole("link", { name: title }).click();
    await expect(page).toHaveURL(path);
    await expect(page.getByRole("heading", { level: 1 })).toHaveText(title);
  });
}

for (const path of ["/writing/does-not-exist", "/projects/does-not-exist", "/does-not-exist"]) {
  test(`${path} is the site's 404 page`, async ({ page }) => {
    const res = await page.goto(path);
    expect(res?.status()).toBe(404);
    await expect(page.getByRole("heading", { level: 1 })).toHaveText("404");
    await expect(page.getByRole("navigation").getByRole("link", { name: "Writings" })).toBeVisible();
  });
}

test("a trailing slash redirects to the canonical URL", async ({ page }) => {
  await page.goto("/writing/");
  await expect(page).toHaveURL("/writing");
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

test("robots.txt points crawlers at a sitemap that lists /contact, posts and projects", async ({ request }) => {
  const robots = await request.get("/robots.txt");
  expect(robots.status()).toBe(200);
  expect(await robots.text()).toContain("Sitemap: https://eora.fi/sitemap.xml");

  const sitemap = await request.get("/sitemap.xml");
  expect(sitemap.status()).toBe(200);
  const urls = await sitemap.text();
  expect(urls).toContain("<loc>https://eora.fi/contact</loc>");
  for (const { path } of entries) expect(urls).toContain(`<loc>https://eora.fi${path}</loc>`);
});

for (const { path, title } of entries) {
  test(`${path} shares as an article with its own preview image`, async ({ page, request }) => {
    await page.goto(path);
    const og = (property: string) => page.locator(`head meta[property="${property}"]`);
    await expect(og("og:title")).toHaveAttribute("content", title);
    await expect(og("og:type")).toHaveAttribute("content", "article");

    // og:image is absolute on eora.fi; fetch the same path from the server under test.
    const image = new URL((await og("og:image").getAttribute("content"))!);
    expect(image.pathname).toContain(`${path}/`); // the entry's own card, not the site-wide one
    const res = await request.get(image.pathname + image.search);
    expect(res.status()).toBe(200);
    expect(res.headers()["content-type"]).toBe("image/png");
  });
}
