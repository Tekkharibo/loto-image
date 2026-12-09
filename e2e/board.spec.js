import { expect, test } from "@playwright/test";
import { GAME } from "./helpers.js";

test.describe("Écran TBI", () => {
  test("seul au tableau : tirer au bouton et au clavier, annuler", async ({ page }) => {
    await page.goto("/?vue=tbi#" + GAME);
    await expect(page.locator(".board-empty")).toBeVisible();
    await page.getByRole("button", { name: /Tirer/ }).click();
    await expect(page.locator(".board-picture")).toBeVisible();
    await expect(page.locator("#boardCount")).toHaveText("1 / 33");
    await page.locator("body").press("ArrowRight");
    await expect(page.locator("#boardCount")).toHaveText("2 / 33");
    await expect(page.locator("#boardHistory img")).toHaveCount(1);
    await page.locator("body").press("ArrowLeft");
    await expect(page.locator("#boardCount")).toHaveText("1 / 33");
  });

  test("le mot s'affiche seulement si la partie écrit les mots", async ({ page }) => {
    await page.goto("/?vue=tbi#" + GAME + "&tirage=0");
    await expect(page.locator(".board-word")).toHaveText("sapin");
    await page.goto("/?vue=tbi#" + GAME.replace("mots=1", "mots=0") + "&tirage=0");
    await expect(page.locator(".board-picture")).toBeVisible();
    await expect(page.locator(".board-word")).toHaveCount(0);
  });

  test("synchronisé avec la vue enseignant (deux fenêtres)", async ({ context }) => {
    const teacher = await context.newPage();
    await teacher.goto("/?vue=enseignant#" + GAME);
    const [board] = await Promise.all([context.waitForEvent("page"), teacher.getByRole("button", { name: /Ouvrir l'écran TBI/ }).click()]);
    await board.waitForLoadState();
    await expect(board.locator(".board-empty")).toBeVisible();

    // Tirage depuis la vue enseignant → l'écran TBI suit.
    await teacher.locator('.pool-item[data-picture="3"]').click();
    await expect(board.locator(".board-word")).toHaveText("cadeau");
    await expect(board.locator("#boardCount")).toHaveText("1 / 33");

    // Tirage depuis le TBI → la vue enseignant suit.
    await board.getByRole("button", { name: /Tirer/ }).click();
    await expect(teacher.locator("#teacherCount")).toHaveText("2 / 33 dessins sortis");

    // Annulation depuis la vue enseignant.
    await teacher.getByRole("button", { name: /Annuler/ }).click();
    await expect(board.locator("#boardCount")).toHaveText("1 / 33");
    await expect(board.locator(".board-word")).toHaveText("cadeau");
  });

  test("un écran TBI ouvert après coup reprend le tirage en cours", async ({ context }) => {
    const teacher = await context.newPage();
    await teacher.goto("/?vue=enseignant#" + GAME + "&tirage=012");
    await expect(teacher.locator("#teacherCount")).toHaveText("3 / 33 dessins sortis");
    const board = await context.newPage();
    await board.goto("/?vue=tbi#" + GAME);
    await expect(board.locator("#boardCount")).toHaveText("3 / 33");
  });

  test("une autre partie (autre code) n'est pas synchronisée", async ({ context }) => {
    const teacher = await context.newPage();
    await teacher.goto("/?vue=enseignant#" + GAME);
    const other = await context.newPage();
    await other.goto("/?vue=tbi#" + GAME.replace("code=TEST", "code=AUTRE"));
    await teacher.getByRole("button", { name: /Tirer/ }).click();
    await expect(teacher.locator("#teacherCount")).toHaveText("1 / 33 dessins sortis");
    await other.waitForTimeout(300);
    await expect(other.locator("#boardCount")).toHaveText("0 / 33");
  });
});
