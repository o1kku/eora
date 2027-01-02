import { expect, test, type Locator, type Page } from "@playwright/test";

const panel = (page: Page) => page.getByRole("region", { name: "Filters" });
// A checkbox's name is its option and the number of projects that option gives, such as "Web 3".
const option = (page: Page, group: string, name: string) =>
  panel(page).getByRole("group", { name: group, exact: true }).getByRole("checkbox", { name });
const card = (page: Page, title: string) => page.getByRole("main").getByRole("link", { name: title, exact: true });

// Projects with values in src/content/projects that tell the filters apart:
// Example project is Web with Next.js, ChessRobot is Hardware with Python, and Rungame is neither Web nor Hardware.
const [web, hardware, neither] = ["Example project", "ChessRobot", "Rungame"];

test("ticking a filter shows only its projects and puts it in the URL, and unticking it undoes both", async ({ page }) => {
  await page.goto("/projects");
  await expect(card(page, hardware)).toBeVisible();
  const webFilter = option(page, "Kind", "Web");
  const promised = (await panel(page).locator("label", { hasText: "Web" }).innerText()).match(/\d+$/)![0];

  await webFilter.click();
  await expect(webFilter).toBeChecked();
  await expect(card(page, web)).toBeVisible();
  await expect(card(page, hardware)).toHaveCount(0);
  await expect(page.getByRole("status")).toHaveText(new RegExp(`^${promised} projects?$`));
  await expect(page).toHaveURL("/projects?type=Web");

  await webFilter.click();
  await expect(webFilter).not.toBeChecked();
  await expect(card(page, hardware)).toBeVisible();
  await expect(page).toHaveURL("/projects");
});

test("two filters of one group show projects with either, and filters of two groups need both", async ({ page }) => {
  await page.goto("/projects");
  await option(page, "Kind", "Web").click();
  await option(page, "Kind", "Hardware").click();
  await expect(card(page, neither)).toHaveCount(0);
  await expect(card(page, web)).toBeVisible();
  await expect(card(page, hardware)).toBeVisible();

  await option(page, "Languages", "Python").click();
  await expect(card(page, web)).toHaveCount(0);
  await expect(card(page, hardware)).toBeVisible();

  // Both groups read `stack`, and still each one has to match.
  await option(page, "Frameworks and libraries", "Next.js").click();
  await expect(card(page, hardware)).toHaveCount(0);
});

test("a filter that no project has says so, and Clear filters brings the list back", async ({ page }) => {
  await page.goto("/projects?from=elsewhere");
  await panel(page).getByRole("button", { name: /^More filters/ }).first().click();
  const unused = panel(page).getByRole("checkbox", { name: / 0$/ }).first();
  await page.evaluate(() => window.scrollTo(0, 500)); // past the top of the list, where the message shows
  await unused.click();
  await expect(page.getByText("No projects match these filters.")).toBeInViewport();
  await expect(card(page, web)).toHaveCount(0);

  await page.getByRole("button", { name: "Clear filters" }).click();
  await expect(card(page, web)).toBeVisible();
  await expect(unused).not.toBeChecked();
  await expect(page).toHaveURL("/projects?from=elsewhere");
});

const toggle = (page: Page, category: string, name: "More" | "Fewer") =>
  panel(page).getByRole("button", { name: `${name} filters for ${category}`, exact: true });
const counts = async (group: Locator) => (await group.locator("label").allInnerTexts()).map((t) => Number(t.match(/\d+$/)![0]));

test("the panel starts with the main groups and the options that projects have, most projects first", async ({ page }) => {
  await page.goto("/projects");
  const groups = panel(page).getByRole("group");
  await expect(groups.locator("legend")).toHaveText(["Kind", "Languages", "Frameworks and libraries", "Databases", "Team"]);
  for (const group of await groups.all()) {
    const shown = await counts(group);
    expect(shown).not.toContain(0);
    expect(shown).toEqual(shown.toSorted((a, b) => b - a));
  }
});

test("More filters shows a category's other groups and options, and Fewer filters hides them again", async ({ page }) => {
  await page.goto("/projects");
  const legends = panel(page).getByRole("group").locator("legend");
  const before = await legends.allInnerTexts();
  await toggle(page, "Tech stack", "More").click();
  await expect(legends).toHaveText(["Kind", "Languages", "Frameworks and libraries", "Databases", "Hardware", "Tools and platforms", "Team"]);
  await expect(option(page, "Databases", "Redis")).toBeVisible();

  await toggle(page, "Tech stack", "Fewer").click();
  await expect(legends).toHaveText(before);
  await expect(option(page, "Databases", "Redis")).toHaveCount(0);
});

test("filtering keeps the options and their order, also those left with no projects", async ({ page }) => {
  await page.goto("/projects");
  const names = async () => (await panel(page).locator("label").allInnerTexts()).map((t) => t.replace(/\s*\d+$/, ""));
  const before = await names();
  await option(page, "Languages", "Python").click();
  await expect(option(page, "Kind", "Web 0")).toBeVisible();
  expect(await names()).toEqual(before);
});

test("a URL that selects a hidden option or group shows it ticked", async ({ page }) => {
  await page.goto("/projects?ai=Some+AI");
  await expect(option(page, "AI use", "Some AI")).toBeChecked();

  await page.goto("/projects?stack=Redis");
  await expect(option(page, "Databases", "Redis")).toBeChecked();
  await expect(page.getByText("No projects match these filters.")).toBeVisible();
});

test("a filtered URL opens filtered, and going back from a project keeps its filters", async ({ page }) => {
  await page.goto("/projects?type=Hardware");
  await expect(option(page, "Kind", "Hardware")).toBeChecked();
  await expect(card(page, web)).toHaveCount(0);
  await option(page, "Languages", "Python").click();
  await expect(page).toHaveURL("/projects?type=Hardware&stack=Python");

  await card(page, hardware).click();
  await expect(page).toHaveURL("/projects/chess-robot");
  await page.goBack();
  await expect(page).toHaveURL("/projects?type=Hardware&stack=Python");
  await expect(option(page, "Languages", "Python")).toBeChecked();
  await expect(card(page, hardware)).toBeVisible();
  await expect(card(page, web)).toHaveCount(0);
});

test("at 1280px wide the filters are to the right of the list and above the footer", async ({ page }) => {
  await page.setViewportSize({ width: 1280, height: 800 });
  await page.goto("/projects?type=Hardware"); // a short list, so the panel is the taller of the two
  await expect(card(page, web)).toHaveCount(0);
  const list = (await page.getByRole("main").getByRole("list").first().boundingBox())!;
  const filters = (await panel(page).boundingBox())!;
  const footer = (await page.getByRole("contentinfo").boundingBox())!;
  expect(filters.x).toBeGreaterThan(list.x + list.width);
  expect(footer.y).toBeGreaterThan(filters.y + filters.height);
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(1280);
  await expect(panel(page).getByRole("button", { name: "Filters (1)" })).toBeHidden();
});

test("at 390px wide the filters open above the list from a button that counts the active ones", async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto("/projects?type=Web&type=Hardware");
  const button = panel(page).getByRole("button", { name: "Filters (2)" });
  await expect(button).toHaveAttribute("aria-expanded", "false");
  await expect(option(page, "Kind", "Web")).toBeHidden();

  await button.click();
  await expect(button).toHaveAttribute("aria-expanded", "true");
  await expect(option(page, "Kind", "Web")).toBeVisible();
  const filters = (await panel(page).boundingBox())!;
  expect((await card(page, web).boundingBox())!.y).toBeGreaterThan(filters.y + filters.height);
});

test("the writings have no filters", async ({ page }) => {
  await page.goto("/writing");
  await expect(page.getByRole("main").getByRole("link", { name: "Hello" })).toBeVisible();
  await expect(panel(page)).toHaveCount(0);
  await expect(page.getByRole("checkbox")).toHaveCount(0);
});
