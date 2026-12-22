import { expect, test, type Locator, type Page } from "@playwright/test";

const tagList = (scope: Page | Locator) => scope.getByRole("list", { name: "Tags" });
// The items in scope that hold an entry and its tags, not the item of a single tag.
const entriesIn = (scope: Locator) => scope.getByRole("listitem").filter({ has: tagList(scope.page()) });
const titleOf = (entry: Locator) => entry.getByRole("link").first().innerText();

// Each place a visitor sees an entry's tags. Example project and Hello are tagged web in src/content.
// The project page is locked, and its no-access dialog makes the page inert, so open it with the e2e code.
const sources = [
  { name: "a project card in /projects", path: "/projects", entry: "Example project" },
  { name: "a post in /writing", path: "/writing", entry: "Hello" },
  { name: "the header of a project's page", path: "/projects/example?code=e2e-example" },
];

for (const { name, path, entry } of sources) {
  test(`a tag on ${name} links to the tag's page`, async ({ page }) => {
    await page.goto(path);
    const main = page.getByRole("main");
    const scope = entry ? entriesIn(main).filter({ has: page.getByRole("link", { name: entry, exact: true }) }) : main;
    await tagList(scope).getByRole("link", { name: "web", exact: true }).click();
    await expect(page).toHaveURL("/tags/web");
    await expect(page.getByRole("heading", { level: 1 })).toHaveText("Tagged web");
    await expect(page).toHaveTitle("Tagged web · eora");
  });
}

// For a list page: the page each tag in it links to, and the titles of the entries that show that tag, in list order.
async function entriesByTagPage(page: Page, path: string) {
  await page.goto(path);
  const byTagPage = new Map<string, string[]>();
  for (const entry of await entriesIn(page.getByRole("main")).all()) {
    const title = await titleOf(entry);
    for (const link of await tagList(entry).getByRole("link").all()) {
      const href = (await link.getAttribute("href"))!;
      byTagPage.set(href, [...(byTagPage.get(href) ?? []), title]);
    }
  }
  return byTagPage;
}

test("each tag's page lists exactly the projects and posts that show the tag, and links to each whole list", async ({ page }) => {
  const kinds = [
    { section: "Projects", all: "/projects", byTagPage: await entriesByTagPage(page, "/projects") },
    { section: "Writings", all: "/writing", byTagPage: await entriesByTagPage(page, "/writing") },
  ];
  expect(kinds[0].byTagPage.get("/tags/web")).toContain("Example project");
  expect(kinds[1].byTagPage.get("/tags/web")).toContain("Hello");

  for (const path of new Set(kinds.flatMap(({ byTagPage }) => [...byTagPage.keys()]))) {
    const res = await page.goto(path);
    expect(res?.status(), path).toBe(200);
    for (const { section, all, byTagPage } of kinds) {
      const region = page.getByRole("region", { name: section });
      const expected = byTagPage.get(path);
      if (!expected) {
        await expect(region, `${section} on ${path}`).toHaveCount(0);
        continue;
      }
      const listed = await Promise.all((await entriesIn(region).all()).map(titleOf));
      expect(listed, `${section} on ${path}`).toEqual(expected);
      await expect(region.getByRole("link", { name: `All ${section.toLowerCase()}`, exact: true })).toHaveAttribute("href", all);
    }
  }
});

test("a tag that no entry has is the site's 404 page", async ({ page }) => {
  const res = await page.goto("/tags/does-not-exist");
  expect(res?.status()).toBe(404);
});

test("the sitemap lists the tag pages", async ({ request }) => {
  const urls = await (await request.get("/sitemap.xml")).text();
  expect(urls).toContain("<loc>https://eora.fi/tags/web</loc>");
});
