import { expect, test } from "@playwright/test";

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
