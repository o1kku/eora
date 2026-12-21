import { expect, test, type Locator, type Page } from "@playwright/test";

// The language a screen reader or the browser uses for an element: that of its nearest ancestor with a lang attribute.
const langOf = (el: Locator) => el.evaluate((e) => e.closest("[lang]")?.getAttribute("lang"));

// src/content/writing/christmas-letter-2026.mdx is the one entry with `lang: "fi"`; its title is English.
const FINNISH_TITLE = "Merry Christmas 2026";
const itemTitled = (page: Page, title: string) =>
  page.getByRole("main").getByRole("listitem").filter({ has: page.getByRole("link", { name: title }) });

test("a Finnish entry marks its body Finnish and keeps its header and the no-access notice English", async ({ page }) => {
  await page.goto("/writing/christmas-letter-2026");
  const notice = page.getByRole("dialog", { name: "You don't have access to this site" });
  await expect(notice).toBeVisible();
  expect(await langOf(notice)).toBe("en");
  expect(await langOf(page.getByRole("heading", { level: 1 }))).toBe("en");
  await expect(page.getByRole("article").locator('[lang="fi"]')).toHaveCount(1);
});

test("an entry with no lang has an English body", async ({ page }) => {
  await page.goto("/writing/hello?code=e2e-writing");
  const body = page.getByRole("heading", { name: "A heading" }); // in the body of src/content/writing/hello.mdx
  await expect(body).toBeVisible();
  expect(await langOf(body)).toBe("en");
});

for (const path of ["/", "/writing"]) {
  test(`${path} labels the Finnish entry, and no English one`, async ({ page }) => {
    await page.goto(path);
    const finnish = itemTitled(page, FINNISH_TITLE);
    await expect(finnish.getByText("FI", { exact: true })).toBeVisible();
    await expect(finnish).toContainText("In Finnish"); // the label's name for screen readers
    await expect(itemTitled(page, "Hello").getByText(/^(EN|FI)$/)).toHaveCount(0);
  });
}
