import { readFile } from "node:fs/promises";
import { expect, test } from "@playwright/test";
import { GAME, HOLES } from "./helpers.js";

async function downloadPdf(page, buttonName) {
  const [download] = await Promise.all([page.waitForEvent("download"), page.getByRole("button", { name: buttonName }).click()]);
  const bytes = await readFile(await download.path());
  return { name: download.suggestedFilename(), bytes };
}
const pageCount = (bytes) => bytes.toString("latin1").match(/\/Type\s*\/Page\b/g)?.length ?? 0;

test.describe("PDF", () => {
  test("cartons : un PDF A4 nommé d'après la partie, 2 cartons par page", async ({ page }) => {
    await page.goto("/#" + GAME);
    const { name, bytes } = await downloadPdf(page, /Cartons \(PDF\)/);
    expect(name).toBe("loto-noel-TEST-cartons.pdf");
    expect(bytes.subarray(0, 5).toString()).toBe("%PDF-");
    expect(pageCount(bytes)).toBe(6); // 12 cartons, 2 par page
    await expect(page.locator("#status")).toHaveText(/PDF prêt/);
  });

  test("grille à trous imprimable", async ({ page }) => {
    await page.goto("/#" + HOLES);
    const { bytes } = await downloadPdf(page, /Cartons \(PDF\)/);
    expect(bytes.subarray(0, 5).toString()).toBe("%PDF-");
  });

  test("dessins à découper : une page", async ({ page }) => {
    await page.goto("/#" + GAME);
    const { name, bytes } = await downloadPdf(page, /Dessins à découper/);
    expect(name).toBe("loto-noel-TEST-dessins.pdf");
    expect(pageCount(bytes)).toBe(1);
  });
});
