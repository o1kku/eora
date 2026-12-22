import { expect, test, type Locator, type Page } from "@playwright/test";

// Every public page: it loads, shows its heading, and logs no errors.
const pages: { path: string; h1: string; title: string }[] = [
  { path: "/", h1: "eora", title: "eora" },
  { path: "/writing", h1: "Writings", title: "Writings · eora" },
  { path: "/projects", h1: "Projects", title: "Projects · eora" },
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

// The optional project fields set in src/content/projects/example.mdx.
const example = {
  role: "Solo developer",
  stack: ["Next.js", "MDX", "Tailwind CSS"],
  cover: "Two overlapping amber circles beside gray bars, a placeholder cover",
  links: { Repo: "https://example.com/repo", "Live demo": "https://example.com/demo" },
};

// True once the image has loaded: a src that 404s still lays out a box, but has no pixels.
const loaded = (img: Locator) => img.evaluate((el: HTMLImageElement) => el.complete && el.naturalWidth > 0);

test("/projects shows a project as a card with its cover and links", async ({ page }) => {
  await page.goto("/projects");
  const card = page
    .getByRole("main")
    .getByRole("listitem")
    .filter({ has: page.getByRole("link", { name: "Example project" }) });
  const cover = card.getByRole("img", { name: example.cover });
  await expect(cover).toBeVisible();
  await expect.poll(() => loaded(cover)).toBe(true);
  await expect(card).toContainText(example.role);
  await expect(card.getByRole("listitem").filter({ hasNot: page.getByRole("link") })).toHaveText(example.stack);
  for (const [name, href] of Object.entries(example.links)) {
    const link = card.getByRole("link", { name, exact: true });
    await expect(link).toHaveAttribute("href", href);
    await link.click({ trial: true }); // fails if the title link, which covers the card, is on top of it
  }
});

test("a project's page shows its role, year, stack, links and cover", async ({ page }) => {
  await page.goto("/projects/example");
  const fact = (n: number) => page.getByRole("definition").nth(n);
  await expect(page.getByRole("term")).toHaveText(["Role", "Year", "Stack", "Links"]);
  await expect(fact(0)).toHaveText(example.role);
  await expect(fact(1)).toHaveText("2026");
  await expect(fact(2).getByRole("listitem")).toHaveText(example.stack);
  for (const [name, href] of Object.entries(example.links)) {
    await expect(fact(3).getByRole("link", { name, exact: true })).toHaveAttribute("href", href);
  }
  await expect.poll(() => loaded(page.getByRole("img", { name: example.cover }))).toBe(true);
});

const nav = (page: Page) => page.getByRole("navigation", { name: "Site" });

test("the nav links Home, Projects, Writings and Contact, and Home goes to the front page", async ({ page }) => {
  await page.goto("/writing");
  await expect(nav(page).getByRole("link")).toHaveText(["Home", "Projects", "Writings", "Contact"]);
  await expect(nav(page).getByRole("link", { name: "Contact" })).toHaveAttribute("href", "#contact");
  await nav(page).getByRole("link", { name: "Home" }).click();
  await expect(page).toHaveURL("/");
});

// The link the nav marks for each page: "page" is this page, "true" is the section it is in.
const marked = [
  { path: "/", link: "Home", current: "page" },
  { path: "/writing", link: "Writings", current: "page" },
  { path: "/writing/hello", link: "Writings", current: "true" },
  { path: "/projects/example", link: "Projects", current: "true" },
];

for (const { path, link, current } of marked) {
  test(`the nav marks ${link} as current on ${path}`, async ({ page }) => {
    await page.goto(path);
    await expect(nav(page).locator("[aria-current]")).toHaveCount(1);
    await expect(nav(page).getByRole("link", { name: link })).toHaveAttribute("aria-current", current);
  });
}

// The sum of red, green and blue of the window's left-most pixel just below the nav, as the visitor sees it.
async function brightnessBelowNav(page: Page) {
  const box = (await nav(page).boundingBox())!;
  const png = await page.screenshot({ clip: { x: 0, y: box.y + box.height + 2, width: 1, height: 1 } });
  return page.evaluate(async (src) => {
    const image = new Image();
    image.src = src;
    await image.decode();
    const canvas = new OffscreenCanvas(1, 1).getContext("2d")!;
    canvas.drawImage(image, 0, 0);
    const [r, g, b] = canvas.getImageData(0, 0, 1, 1).data;
    return r + g + b;
  }, `data:image/png;base64,${png.toString("base64")}`);
}

test("the nav stays at the top of the window and casts a shadow across it once the page scrolls", async ({ page }) => {
  await page.setViewportSize({ width: 1280, height: 300 }); // short enough that the front page scrolls
  await page.goto("/");
  const atTop = await brightnessBelowNav(page);

  await page.mouse.wheel(0, 300);
  await expect(page.getByRole("heading", { level: 1 })).not.toBeInViewport();
  expect((await nav(page).boundingBox())?.y).toBe(0);
  await expect.poll(() => brightnessBelowNav(page)).toBeLessThan(atTop);

  await page.mouse.wheel(0, -1000);
  await expect.poll(() => brightnessBelowNav(page)).toBe(atTop);
});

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

test("robots.txt points crawlers at a sitemap that lists posts and projects", async ({ request }) => {
  const robots = await request.get("/robots.txt");
  expect(robots.status()).toBe(200);
  expect(await robots.text()).toContain("Sitemap: https://eora.fi/sitemap.xml");

  const sitemap = await request.get("/sitemap.xml");
  expect(sitemap.status()).toBe(200);
  const urls = await sitemap.text();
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
