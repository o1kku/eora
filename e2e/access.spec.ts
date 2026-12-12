import { expect, test, type Page } from "@playwright/test";

// Plaintext of the e2e codes in src/content/access.ts. Anyone can read them here,
// so they grant only the example project and the hello post.
const exampleCode = "e2e-example"; // projects: ["example"]
const expiredCode = "e2e-expired"; // projects: ["example"], expired
const writingCode = "e2e-writing"; // writing: ["hello"]

const NOTICE = "You don't have access to this site";
const notice = (page: Page) => page.getByRole("dialog", { name: NOTICE });
const goBackLink = (page: Page) => notice(page).getByRole("link", { name: "Go back" });
async function expectNotice(page: Page) {
  await expect(notice(page)).toBeVisible();
  await expect(goBackLink(page)).toBeVisible();
}
// A heading in the body of src/content/projects/example.mdx.
const exampleBody = (page: Page) => page.getByRole("heading", { name: "What it covers" });
// A heading in the body of src/content/writing/hello.mdx.
const helloBody = (page: Page) => page.getByRole("heading", { name: "A heading" });

let errors: string[];
test.beforeEach(({ page }) => {
  errors = [];
  page.on("console", (m) => m.type() === "error" && errors.push(m.text()));
  page.on("pageerror", (e) => errors.push(e.message));
});
test.afterEach(() => expect(errors).toEqual([]));

// Marks <html> if the notice is ever in the page, even for one frame before React settles.
// The mark lives in the document, so check it before the next full page load.
async function watchForNotice(page: Page) {
  await page.addInitScript((text) => {
    new MutationObserver(() => {
      if (document.body?.innerText.includes(text)) document.documentElement.dataset.sawNotice = "";
    }).observe(document, { childList: true, subtree: true, characterData: true, attributes: true });
  }, NOTICE);
}
const expectNoNoticeFlash = async (page: Page) => expect(page.locator("html[data-saw-notice]")).toHaveCount(0);

test("a locked project shows its header and a no-access dialog, not its body", async ({ page }) => {
  await page.goto("/projects/example");
  await expect(page.getByRole("heading", { level: 1 })).toHaveText("Example project");
  await expectNotice(page);
  await expect(exampleBody(page)).toHaveCount(0);
});

test("a code link unlocks the project, leaves the URL, and keeps it unlocked", async ({ page }) => {
  await watchForNotice(page);
  await page.goto(`/projects/example?code=${exampleCode}`);
  await expect(exampleBody(page)).toBeVisible();
  await expect(page).toHaveURL("/projects/example");
  await expectNoNoticeFlash(page);

  await page.reload();
  await expect(exampleBody(page)).toBeVisible();
  await expectNoNoticeFlash(page);

  await page.goto("/projects");
  await page.getByRole("main").getByRole("link", { name: "Example project" }).click();
  await expect(exampleBody(page)).toBeVisible();
  await expectNoNoticeFlash(page);

  await page.goto("/projects/example");
  await expect(exampleBody(page)).toBeVisible();
  await expectNoNoticeFlash(page);
});

test("a code link works on any page", async ({ page }) => {
  await page.goto(`/?code=${exampleCode}`);
  await expect(page).toHaveURL("/");
  await page.goto("/projects/example");
  await expect(exampleBody(page)).toBeVisible();
});

for (const [name, code] of [
  ["an expired code", expiredCode],
  ["a code for writing only", writingCode],
]) {
  test(`${name} does not unlock the project`, async ({ page }) => {
    await page.goto(`/projects/example?code=${code}`);
    await expectNotice(page);
    await expect(exampleBody(page)).toHaveCount(0);
  });
}

test("a wrong code does nothing", async ({ page }) => {
  await page.goto("/projects/example?code=wrong");
  await expectNotice(page);
  await expect(page).toHaveURL("/projects/example?code=wrong");
});

test("a locked post shows its header and a no-access dialog, not its body", async ({ page }) => {
  await page.goto("/writing/hello");
  await expect(page.getByRole("heading", { level: 1 })).toHaveText("Hello");
  await expectNotice(page);
  await expect(helloBody(page)).toHaveCount(0);
});

test("a code link for the post unlocks it", async ({ page }) => {
  await page.goto(`/writing/hello?code=${writingCode}`);
  await expect(helloBody(page)).toBeVisible();
  await expect(notice(page)).toHaveCount(0);
});

test("a code for a project only does not unlock the post", async ({ page }) => {
  await page.goto(`/writing/hello?code=${exampleCode}`);
  await expectNotice(page);
  await expect(helloBody(page)).toHaveCount(0);
});

// Escape must leave too: the body stays hidden, so a closed dialog would strand the visitor.
for (const [name, goBack] of [
  ["Go back", (page: Page) => goBackLink(page).click()],
  ["Escape", (page: Page) => page.keyboard.press("Escape")],
] as const) {
  test(`${name} returns to the previous page of the site`, async ({ page }) => {
    await page.goto("/writing");
    await page.goto("/projects/example");
    await expectNotice(page);
    await goBack(page);
    await expect(page).toHaveURL("/writing");
  });

  test(`${name} goes to the list when the visitor came from elsewhere`, async ({ page }) => {
    await page.goto("/projects/example");
    await expectNotice(page);
    await goBack(page);
    await expect(page).toHaveURL("/projects");
  });
}
