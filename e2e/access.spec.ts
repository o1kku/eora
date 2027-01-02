import { expect, test, type Locator, type Page } from "@playwright/test";
import { codes, type Code } from "../src/content/access";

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

// Types a code into the code form opened from `scope` (the footer, or the no-access dialog,
// which makes the rest of the page inert) and submits it. Wait for the page to hydrate first.
async function typeCode(page: Page, scope: Locator, code: string) {
  await scope.getByRole("button", { name: "Have an access code?" }).click();
  const dialog = page.getByRole("dialog", { name: "Enter an access code" });
  await dialog.getByLabel("Access code").fill(code);
  await dialog.getByRole("button", { name: "Unlock" }).click();
  return dialog;
}

// The footer's code dialog: its name is "Enter an access code" while it shows the form,
// and "Unlocked for you" while it lists what the visitor's codes open.
const codeForm = (page: Page) => page.getByRole("dialog", { name: "Enter an access code" });
const unlocked = (page: Page) => page.getByRole("dialog", { name: "Unlocked for you" });

// No notice to wait for on a page the visitor can read: retry the click until React has hydrated the button.
async function openFooterDialog(page: Page) {
  await expect(async () => {
    await page.getByRole("contentinfo").getByRole("button", { name: "Have an access code?" }).click();
    await expect(page.getByRole("dialog")).toBeVisible({ timeout: 500 });
  }).toPass();
}

test("a code typed in the footer form lists exactly the entries it opened, which link to their pages", async ({ page }) => {
  await page.goto("/");
  await openFooterDialog(page);
  await expect(page.getByRole("contentinfo").getByRole("button", { name: "Have an access code?" })).toHaveCSS("cursor", "pointer");
  await expect(codeForm(page).getByRole("button", { name: "Unlock" })).toHaveCSS("cursor", "pointer");
  await codeForm(page).getByLabel("Access code").fill(exampleCode);
  await codeForm(page).getByRole("button", { name: "Unlock" }).click();
  await expect(unlocked(page).getByRole("link")).toHaveText(["Example project"]);
  await expect(unlocked(page)).not.toContainText("e2e"); // a code's note is for the owner only

  await unlocked(page).getByRole("button", { name: "Add a code" }).click();
  await codeForm(page).getByLabel("Access code").fill(writingCode);
  await codeForm(page).getByRole("button", { name: "Unlock" }).click();
  await expect(unlocked(page).getByRole("link")).toHaveText(["Example project", "Hello"]);

  await unlocked(page).getByRole("link", { name: "Example project" }).click();
  await expect(page).toHaveURL("/projects/example");
  await expect(unlocked(page)).toBeHidden();
  await expect(exampleBody(page)).toBeVisible();
});

// The repo has only the hash of a code that grants a whole kind, so put the hashes where the browser keeps them.
async function holdCodes(page: Page, hashes: string[]) {
  await page.addInitScript((stored) => localStorage.setItem("eora:codes", stored), JSON.stringify(hashes));
}
function hashGranting(grants: Code["grants"]) {
  const code = (codes as Code[]).find((c) => !c.expires && JSON.stringify(c.grants) === JSON.stringify(grants));
  if (!code) throw new Error(`no code grants ${JSON.stringify(grants)}`);
  return code.hash;
}

test("a code for a whole kind shows one link to its list, beside the single entries of another code", async ({ page }) => {
  await holdCodes(page, [hashGranting({ projects: "all" }), hashGranting({ projects: ["example"] }), hashGranting({ writing: ["hello"] })]);
  await page.goto("/");
  await openFooterDialog(page);
  await expect(unlocked(page).getByRole("link")).toHaveText(["All projects", "Hello"]);

  await unlocked(page).getByRole("link", { name: "All projects" }).click();
  await expect(page).toHaveURL("/projects");
  await expect(unlocked(page)).toBeHidden();
});

test("codes for both kinds show All projects and All writings", async ({ page }) => {
  await holdCodes(page, [hashGranting({ projects: "all" }), hashGranting({ writing: "all" })]);
  await page.goto("/");
  await openFooterDialog(page);
  await expect(unlocked(page).getByRole("link")).toHaveText(["All projects", "All writings"]);
  await expect(unlocked(page).getByRole("link", { name: "All writings" })).toHaveAttribute("href", "/writing");
});

test("forgetting the code locks the page again, also after a reload", async ({ page }) => {
  await page.goto(`/projects/example?code=${exampleCode}`);
  await expect(exampleBody(page)).toBeVisible();
  await openFooterDialog(page);
  await unlocked(page).getByRole("button", { name: "Forget code" }).click();
  await expect(unlocked(page)).toBeHidden();
  await expectNotice(page);
  await expect(exampleBody(page)).toHaveCount(0);

  await page.reload();
  await expectNotice(page);
  await expect(exampleBody(page)).toHaveCount(0);
});

// The item in the main list whose title links to `title`.
const listed = (page: Page, title: string) =>
  page.getByRole("main").getByRole("listitem").filter({ has: page.getByRole("link", { name: title, exact: true }) });
const lock = (item: Locator) => item.getByRole("img", { name: "Locked", exact: true });

test("a locked entry carries a lock in the lists, which goes away once the visitor's code unlocks it", async ({ page }) => {
  await page.goto("/projects");
  await expect(lock(listed(page, "Example project"))).toBeVisible();
  await page.goto("/writing");
  await expect(lock(listed(page, "Hello"))).toBeVisible();

  await page.goto(`/projects?code=${exampleCode}`);
  await expect(listed(page, "Example project")).toBeVisible();
  await expect(listed(page, "Example project").getByRole("img", { name: /lock/i })).toHaveCount(0);
  // The front page lists both. The page renders every lock until it has read the visitor's codes,
  // so the post's lock means something only once the project's lock has gone.
  await page.goto("/");
  await expect(listed(page, "Example project")).toBeVisible();
  await expect(lock(listed(page, "Example project"))).toHaveCount(0);
  await expect(lock(listed(page, "Hello"))).toBeVisible();
});

test("a code typed in the no-access dialog unlocks the page in place and keeps it unlocked", async ({ page }) => {
  await page.goto("/projects/example");
  await expect(notice(page)).toBeVisible();
  const dialog = await typeCode(page, notice(page), exampleCode);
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
  test(`${name} typed in the code form shows an error and unlocks nothing`, async ({ page }) => {
    await page.goto("/projects/example");
    await expect(notice(page)).toBeVisible();
    const dialog = await typeCode(page, notice(page), code);
    await expect(dialog.getByRole("alert")).toHaveText(problem);
    await expect(dialog).toBeVisible();
    await expect(exampleBody(page)).toHaveCount(0);

    await page.keyboard.press("Escape");
    await expect(dialog).toBeHidden();
    await expect(notice(page)).toBeVisible();

    await notice(page).getByRole("button", { name: "Have an access code?" }).click();
    await expect(dialog.getByLabel("Access code")).toHaveValue("");
    await expect(dialog.getByRole("alert")).toHaveCount(0);
    await dialog.getByRole("button", { name: "Close" }).click();
    await expect(dialog).toBeHidden();
  });
}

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
