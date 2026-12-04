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
