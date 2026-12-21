import { expect, test, type Page } from "@playwright/test";

const section = (page: Page, name: string) => page.getByRole("region", { name });

// The front page's two lists: an entry in each, and the page its link opens.
// Example project is listed because src/content/home.ts selects it.
const lists = [
  { name: "Latest writings", title: "Hello", path: "/writing/hello" },
  { name: "Selected projects", title: "Example project", path: "/projects/example" },
];

for (const { name, title, path } of lists) {
  test(`the front page lists ${title} under ${name} and links to it`, async ({ page }) => {
    await page.goto("/");
    await section(page, name).getByRole("link", { name: title }).click();
    await expect(page).toHaveURL(path);
  });
}

for (const { width, beside } of [
  { width: 1280, beside: true },
  { width: 375, beside: false },
]) {
  test(`at ${width}px wide Selected projects is ${beside ? "beside" : "below"} Latest writings`, async ({ page }) => {
    await page.setViewportSize({ width, height: 900 });
    await page.goto("/");
    const writings = (await section(page, "Latest writings").boundingBox())!;
    const projects = (await section(page, "Selected projects").boundingBox())!;
    if (beside) {
      expect(projects.y).toBe(writings.y);
      expect(projects.x).toBeGreaterThan(writings.x + writings.width);
    } else {
      expect(projects.y).toBeGreaterThan(writings.y + writings.height);
    }
  });
}
