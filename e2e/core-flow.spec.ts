import path from "node:path";
import { expect, test, type Browser, type Page } from "@playwright/test";

async function signIn(page: Page, name: string): Promise<void> {
  await page.goto("/sign-in");
  await page.getByRole("button", { name: new RegExp(`Continue as ${name}`) }).click();
  await expect(page.getByRole("heading", { name: "Documents", exact: true })).toBeVisible();
}

const editor = (page: Page) => page.getByRole("textbox", { name: "Document content" });

/** Waits until the saved document, read through the API, contains `text` (autosave is debounced). */
async function expectSaved(page: Page, ...texts: string[]): Promise<void> {
  const id = page.url().split("/documents/")[1];
  for (const text of texts) {
    await expect
      .poll(async () => JSON.stringify(await (await page.request.get(`/api/documents/${id}`)).json()))
      .toContain(text);
  }
}

test("write, share and edit a document across two users", async ({ page, browser }: { page: Page; browser: Browser }) => {
  // Alice creates and formats a document.
  await signIn(page, "Alice");
  await page.getByRole("button", { name: "New document" }).click();
  await expect(page).toHaveURL(/\/documents\//);

  await page.getByRole("textbox", { name: "Document title" }).fill("Q1 plan");
  await editor(page).click();
  await page.getByLabel("Text style").selectOption("1");
  await page.keyboard.type("Goals");
  await page.keyboard.press("Enter");
  await page.getByRole("button", { name: "Bold" }).click();
  await page.keyboard.type("Ship the core");
  await page.getByRole("button", { name: "Bold" }).click();
  await page.keyboard.press("Enter");
  await page.getByRole("button", { name: "Bulleted list" }).click();
  await page.keyboard.type("Editor");
  await page.keyboard.press("Enter");
  await page.keyboard.type("Sharing");

  await expectSaved(page, "Sharing", "Q1 plan");
  await expect(page.getByRole("status")).toHaveText("Saved");

  // The formatting survives a reload.
  await page.reload();
  await expect(editor(page).getByRole("heading", { level: 1, name: "Goals" })).toBeVisible();
  await expect(editor(page).locator("strong")).toHaveText("Ship the core");
  await expect(editor(page).getByRole("listitem")).toHaveCount(2);

  // Alice shares it with Bob.
  await page.getByRole("button", { name: "Share", exact: true }).click();
  const dialog = page.getByRole("dialog", { name: "Share this document" });
  await dialog.getByLabel("Email of a DocGo user").fill("bob@example.com");
  await dialog.getByRole("button", { name: "Share", exact: true }).click();
  await expect(dialog.getByRole("button", { name: "Remove Bob Chen" })).toBeVisible();
  await dialog.getByRole("button", { name: "Done" }).click();

  // Bob, in his own browser context, finds it under Shared with me and edits it.
  const bobContext = await browser.newContext();
  const bob = await bobContext.newPage();
  await signIn(bob, "Bob");
  const shared = bob.getByRole("region", { name: "Shared with me" });
  // The seeded welcome document is shared with Bob too, so look at the Q1 plan row.
  const row = shared.getByRole("link", { name: /Q1 plan/ });
  await expect(row).toContainText("Owner: Alice Rivera");
  await row.click();
  await expect(bob.getByText("Shared with you by Alice Rivera")).toBeVisible();
  await expect(bob.getByRole("button", { name: "Share", exact: true })).toHaveCount(0);

  await editor(bob).click();
  await bob.keyboard.press("Control+End");
  await bob.keyboard.type(" and Bob's edit");
  await expectSaved(bob, "Bob's edit");

  // Alice reloads and sees Bob's edit.
  await page.reload();
  await expect(editor(page)).toContainText("Bob's edit");
  await bobContext.close();
});

test("importing a Markdown file opens it as a document", async ({ page }) => {
  await signIn(page, "Alice");
  await page
    .getByLabel("Choose a file to import")
    .setInputFiles(path.join(process.cwd(), "test", "fixtures", "sample.md"));
  await expect(page).toHaveURL(/\/documents\//);
  await expect(editor(page).getByRole("heading", { level: 1, name: "Project plan" })).toBeVisible();
  await expect(page.getByRole("textbox", { name: "Document title" })).toHaveValue("sample");
});
