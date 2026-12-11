import { expect, test, type Page } from "@playwright/test";

// Plaintext of the e2e codes in src/content/access.ts. Anyone can read them here,
// so they grant only the example project and the hello post.
const exampleCode = "e2e-example"; // projects: ["example"]
const expiredCode = "e2e-expired"; // projects: ["example"], expired
const writingCode = "e2e-writing"; // writing: ["hello"]

const NOTICE = "You don't have access to this site";
const notice = (page: Page) => page.getByText(NOTICE);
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
    }).observe(document, { childList: true, subtree: true, characterData: true });
  }, NOTICE);
}
const expectNoNoticeFlash = async (page: Page) => expect(page.locator("html[data-saw-notice]")).toHaveCount(0);

test("a locked project shows its header and a notice, not its body", async ({ page }) => {
  await page.goto("/projects/example");
  await expect(page.getByRole("heading", { level: 1 })).toHaveText("Example project");
  await expect(notice(page)).toBeVisible();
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
    await expect(notice(page)).toBeVisible();
    await expect(exampleBody(page)).toHaveCount(0);
  });
}

test("a wrong code does nothing", async ({ page }) => {
  await page.goto("/projects/example?code=wrong");
  await expect(notice(page)).toBeVisible();
  await expect(page).toHaveURL("/projects/example?code=wrong");
});

// Types a code into the footer form and submits it. Wait for the notice first: the
// button works only once React has hydrated the page.
async function typeCode(page: Page, code: string) {
  await page.getByRole("button", { name: "Have an access code?" }).click();
  const dialog = page.getByRole("dialog", { name: "Enter an access code" });
  await dialog.getByLabel("Access code").fill(code);
  await dialog.getByRole("button", { name: "Unlock" }).click();
  return dialog;
}

test("a code typed in the footer form unlocks the page in place and keeps it unlocked", async ({ page }) => {
  await page.goto("/projects/example");
  await expect(notice(page)).toBeVisible();
  const dialog = await typeCode(page, exampleCode);
  await expect(dialog).toBeHidden();
  await expect(exampleBody(page)).toBeVisible();
  await expect(notice(page)).toHaveCount(0);

  await page.reload();
  await expect(exampleBody(page)).toBeVisible();
});

for (const [name, code, problem] of [
  ["a wrong code", "wrong", "That code doesn't work."],
  ["an expired code", expiredCode, "That code has expired."],
]) {
  test(`${name} typed in the footer form shows an error and unlocks nothing`, async ({ page }) => {
    await page.goto("/projects/example");
    await expect(notice(page)).toBeVisible();
    const dialog = await typeCode(page, code);
    await expect(dialog.getByRole("alert")).toHaveText(problem);
    await expect(dialog).toBeVisible();
    await expect(exampleBody(page)).toHaveCount(0);

    await page.keyboard.press("Escape");
    await expect(dialog).toBeHidden();
    await expect(notice(page)).toBeVisible();

    await page.getByRole("button", { name: "Have an access code?" }).click();
    await expect(dialog.getByLabel("Access code")).toHaveValue("");
    await expect(dialog.getByRole("alert")).toHaveCount(0);
    await dialog.getByRole("button", { name: "Close" }).click();
    await expect(dialog).toBeHidden();
  });
}

test("a locked post shows its header and a notice, not its body", async ({ page }) => {
  await page.goto("/writing/hello");
  await expect(page.getByRole("heading", { level: 1 })).toHaveText("Hello");
  await expect(notice(page)).toBeVisible();
  await expect(helloBody(page)).toHaveCount(0);
});

test("a code link for the post unlocks it", async ({ page }) => {
  await page.goto(`/writing/hello?code=${writingCode}`);
  await expect(helloBody(page)).toBeVisible();
  await expect(notice(page)).toHaveCount(0);
});

test("a code for a project only does not unlock the post", async ({ page }) => {
  await page.goto(`/writing/hello?code=${exampleCode}`);
  await expect(notice(page)).toBeVisible();
  await expect(helloBody(page)).toHaveCount(0);
});

test("Go back returns to the previous page of the site", async ({ page }) => {
  await page.goto("/writing");
  await page.goto("/projects/example");
  await page.getByRole("link", { name: "Go back" }).click();
  await expect(page).toHaveURL("/writing");
});

test("Go back goes to the list when the visitor came from elsewhere", async ({ page }) => {
  await page.goto("/projects/example");
  await page.getByRole("link", { name: "Go back" }).click();
  await expect(page).toHaveURL("/projects");
});
