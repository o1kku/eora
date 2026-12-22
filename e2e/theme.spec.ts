import { expect, test, type Locator, type Page } from "@playwright/test";

// The hello post, unlocked by its e2e code (see e2e/access.spec.ts): its body is prose, which has its own dark colors.
const POST = "/writing/hello?code=e2e-writing";

type Shade = "dark" | "light";
type Option = "Light" | "Dark" | "System";

const option = (page: Page, name: Option) => page.getByRole("radiogroup", { name: "Theme" }).getByRole("radio", { name });

// Whether a color of an element reads as dark or light. A canvas turns any color syntax, such as lab(), into RGB.
function shade(locator: Locator, property: "color" | "backgroundColor"): Promise<Shade> {
  return locator.evaluate((el, p) => {
    const canvas = new OffscreenCanvas(1, 1).getContext("2d")!;
    canvas.fillStyle = getComputedStyle(el)[p];
    canvas.fillRect(0, 0, 1, 1);
    const [r, g, b] = canvas.getImageData(0, 0, 1, 1).data;
    return r + g + b < 3 * 128 ? "dark" : "light";
  }, property);
}

// The page behind the title, and the title itself: the server renders both, so they show before React runs.
async function colors(page: Page) {
  return {
    background: await shade(page.locator("body"), "backgroundColor"),
    title: await shade(page.getByRole("heading", { level: 1 }), "color"),
  };
}

// The post's body, which only shows once the access gate has run.
const bodyText = (page: Page) => shade(page.getByRole("article").getByRole("paragraph").first(), "color");

const looks: Record<Shade, { background: Shade; title: Shade }> = {
  dark: { background: "dark", title: "light" },
  light: { background: "light", title: "dark" },
};

test("without a pick, the colors follow the OS setting, also when it changes", async ({ page }) => {
  await page.emulateMedia({ colorScheme: "dark" });
  await page.goto(POST);
  await expect(option(page, "System")).toBeChecked();
  await expect.poll(() => colors(page)).toEqual(looks.dark);
  await expect.poll(() => bodyText(page)).toBe("light");

  await page.emulateMedia({ colorScheme: "light" });
  await expect.poll(() => colors(page)).toEqual(looks.light);
  await expect.poll(() => bodyText(page)).toBe("dark");
});

// Each pick is made under the opposite OS setting, so following the OS instead of the pick fails.
for (const { pick, os, shown } of [
  { pick: "Dark", os: "light", shown: "dark" },
  { pick: "Light", os: "dark", shown: "light" },
] as const) {
  test(`picking ${pick} under a ${os} OS shows ${shown} colors, from the first paint of a reload`, async ({ page }) => {
    await page.emulateMedia({ colorScheme: os });
    await page.goto(POST);
    await option(page, pick).check();
    await expect.poll(() => colors(page)).toEqual(looks[shown]);
    await expect.poll(() => bodyText(page)).toBe(shown === "dark" ? "light" : "dark");

    // With the site's scripts blocked React never hydrates, so these are the colors of the first paint.
    const scripts = /\/_next\/static\/.+\.js$/;
    await page.route(scripts, (route) => route.abort());
    await page.reload();
    expect(await colors(page)).toEqual(looks[shown]);

    await page.unroute(scripts);
    await page.reload();
    await expect(option(page, pick)).toBeChecked();
    await expect.poll(() => colors(page)).toEqual(looks[shown]);
  });
}

test("picking System again goes back to the OS setting, also after a reload", async ({ page }) => {
  await page.emulateMedia({ colorScheme: "dark" });
  await page.goto(POST);
  await option(page, "Light").check();
  await expect.poll(() => colors(page)).toEqual(looks.light);

  await option(page, "System").check();
  await expect.poll(() => colors(page)).toEqual(looks.dark);
  await page.reload();
  await expect(option(page, "System")).toBeChecked();
  await expect.poll(() => colors(page)).toEqual(looks.dark);
});

test("the 404 page shows the picked theme too", async ({ page }) => {
  await page.emulateMedia({ colorScheme: "dark" });
  await page.goto("/");
  await option(page, "Light").check();
  await page.goto("/does-not-exist");
  await expect.poll(() => colors(page)).toEqual(looks.light);
});
