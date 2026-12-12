import { expect, test } from "@playwright/test";

test("the footer credits the site and holds the access code button", async ({ page }) => {
  await page.goto("/");
  const footer = page.getByRole("contentinfo");
  await expect(footer.getByText("Oliver Ekman - eora.fi")).toBeVisible();
  await expect(footer.getByRole("button", { name: "Have an access code?" })).toBeVisible();
});

// The window height decides whether /projects is shorter or taller than the screen.
test("on a short page the footer sits at the bottom of the window", async ({ page }) => {
  await page.setViewportSize({ width: 1280, height: 2000 });
  await page.goto("/projects");
  const box = await page.getByRole("contentinfo").boundingBox();
  expect(box!.y + box!.height).toBeCloseTo(2000, 0);
});

test("on a long page the footer shows only after scrolling to the end", async ({ page }) => {
  await page.setViewportSize({ width: 1280, height: 200 });
  await page.goto("/projects");
  const footer = page.getByRole("contentinfo");
  await expect(footer).not.toBeInViewport();
  await page.evaluate(() => window.scrollTo(0, document.documentElement.scrollHeight));
  await expect(footer).toBeInViewport();
  const box = await footer.boundingBox();
  expect(box!.y + box!.height).toBeCloseTo(200, 0);
});
