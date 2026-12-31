import { expect, test, type Page } from "@playwright/test";

// Plaintext of e2e codes in src/content/access.ts, as in e2e/access.spec.ts.
const writingCode = "e2e-writing"; // writing: ["hello"]
const exampleCode = "e2e-example"; // projects: ["example"]

// The body of src/content/writing/hello.mdx has between 221 and 440 words, that of
// src/content/projects/example.mdx fewer than 221, at 220 words a minute.
const readingTimes = [
  { list: "/writing", title: "Hello", time: "2 min read" },
  { list: "/projects", title: "Example project", time: "1 min read" },
  { list: "/", title: "Hello", time: "2 min read" },
];

for (const { list, title, time } of readingTimes) {
  test(`${list} shows ${title} with its reading time`, async ({ page }) => {
    await page.goto(list);
    const item = page
      .getByRole("main")
      .getByRole("listitem")
      .filter({ has: page.getByRole("link", { name: title, exact: true }) });
    await expect(item).toContainText(time);
  });
}

for (const { path, date, time } of [
  { path: "/writing/hello", date: "4 Dec 2026", time: "2 min read" },
  { path: "/projects/example", date: "10 Dec 2026", time: "1 min read" },
]) {
  test(`${path} shows its reading time after its date, without a code`, async ({ page }) => {
    await page.goto(path);
    await expect(page.getByRole("article").getByText(`${date} · ${time}`, { exact: true })).toBeVisible();
  });
}

const contents = (page: Page) => page.getByRole("navigation", { name: "Contents" });

test("a post with three or more sections opens with a table of contents whose links jump to them", async ({ page }) => {
  await page.setViewportSize({ width: 1280, height: 300 }); // short, so a section starts below the window and the page scrolls past it
  await page.goto(`/writing/hello?code=${writingCode}`);
  await expect(contents(page).getByRole("link")).toHaveText([
    "A heading",
    "Reading time",
    "Table of contents",
    "A smaller heading",
  ]);

  const heading = page.getByRole("heading", { name: "Reading time" });
  await expect(heading).not.toBeInViewport();
  await contents(page).getByRole("link", { name: "Reading time" }).click();
  await expect(page).toHaveURL("/writing/hello#reading-time");
  await expect(heading).toBeInViewport();
  // The nav bar stays at the top of the window, so the heading must land below it, not under it.
  const bar = (await page.getByRole("navigation", { name: "Site" }).boundingBox())!;
  expect((await heading.boundingBox())!.y).toBeGreaterThanOrEqual(bar.y + bar.height);
});

test("an entry with fewer than three sections has no table of contents", async ({ page }) => {
  await page.goto(`/projects/example?code=${exampleCode}`);
  await expect(page.getByRole("heading", { name: "What it covers" })).toBeVisible();
  await expect(contents(page)).toHaveCount(0);
});

test("a locked post does not show its table of contents to a visitor without a code", async ({ page }) => {
  await page.goto("/writing/hello");
  await expect(page.getByRole("dialog", { name: "You don't have access to this site" })).toBeVisible();
  await expect(contents(page)).toHaveCount(0);
  await expect(page.getByText("A smaller heading")).toHaveCount(0);
});

// A list is newest first: Previous links to the entry below this one in the list, and Next to the one above.
for (const kind of ["writing", "projects"]) {
  test(`each ${kind} page links to the ${kind} entries just before and after it in date order`, async ({ page }) => {
    await page.goto(`/${kind}`);
    const listed = await page
      .getByRole("main")
      .locator(`a[href^="/${kind}/"]`)
      .evaluateAll((links) =>
        links.map((a) => ({
          href: a.getAttribute("href")!,
          title: a.textContent!,
          date: a.closest("li")!.querySelector("time")!.dateTime,
        })),
      );
    expect(listed.length).toBeGreaterThan(1);
    expect(listed.map((e) => e.date)).toEqual(listed.map((e) => e.date).sort().reverse());

    for (const [i, { href }] of listed.entries()) {
      await page.goto(href);
      const pager = page.getByRole("navigation", { name: "Previous and next" });
      for (const [name, neighbor] of [
        [/^Previous/, listed[i + 1]],
        [/^Next/, listed[i - 1]],
      ] as const) {
        const link = pager.getByRole("link", { name });
        if (neighbor) {
          await expect(link).toHaveAttribute("href", neighbor.href);
          await expect(link).toContainText(neighbor.title);
        } else {
          await expect(link).toHaveCount(0);
        }
      }
    }
  });
}
