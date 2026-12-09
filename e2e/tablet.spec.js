import { blockAnalytics, cardCells, GAME, hashParams, HOLES, expect, test } from "./helpers.js";

test.use({ viewport: { width: 1024, height: 768 }, hasTouch: true });

const marks = (page) => page.locator('#playCard [data-role="mark"]');

test.describe("Tablette", () => {
  test("l'élève choisit son carton, le lien le retient", async ({ page }) => {
    await page.goto("/?vue=tablette#" + GAME);
    await expect(page.getByText("Quel est le numéro de ton carton")).toBeVisible();
    await expect(page.locator(".pick-number")).toHaveCount(12);
    await page.getByRole("button", { name: "7", exact: true }).click();
    await expect(page.locator('#playCard [data-role="number"]')).toHaveText("n° 7");
    expect((await hashParams(page)).carton).toBe("7");
  });

  test("le carton est le même que sur papier (même partie, même numéro)", async ({ page }) => {
    await page.goto("/#" + GAME);
    const printed = page.locator('#preview [data-role="card"][data-number="2"]');
    await expect(printed).toBeVisible();
    const cells = await cardCells(printed);
    await page.goto("/?vue=tablette#" + GAME + "&carton=2");
    await expect(page.locator('#playCard [data-role="card"]')).toBeVisible();
    expect(await cardCells(page.locator("#playCard"))).toEqual(cells);
  });

  test("toucher un dessin pose un jeton, toucher encore l'enlève ; les jetons restent après rechargement", async ({ page }) => {
    await page.goto("/?vue=tablette#" + GAME + "&carton=3");
    await page.locator('#playCard [data-cell="0"]').click();
    await expect(marks(page)).toHaveCount(1);
    await page.locator('#playCard [data-cell="4"]').click();
    await expect(marks(page)).toHaveCount(2);
    await page.reload();
    await expect(marks(page)).toHaveCount(2);
    await page.locator('#playCard [data-cell="0"]').click();
    await expect(marks(page)).toHaveCount(1);
  });

  test("une case vide ne prend pas de jeton", async ({ page }) => {
    await page.goto("/?vue=tablette#" + HOLES + "&carton=1");
    await expect(page.locator("#playCard [data-blank]")).toHaveCount(3);
    await page.locator("#playCard [data-blank]").first().click();
    await expect(marks(page)).toHaveCount(0);
  });

  test("une ligne complète : « Loto ! Lève la main »", async ({ page }) => {
    await page.goto("/?vue=tablette#" + GAME + "&carton=1");
    for (const i of [0, 1]) await page.locator(`#playCard [data-cell="${i}"]`).click();
    await expect(page.locator("#playWin")).toBeHidden();
    await page.locator('#playCard [data-cell="2"]').click();
    await expect(page.locator("#playWin")).toBeVisible();
    await expect(page.locator('#playCard [data-role="win"]')).toHaveCount(3);
  });

  test("ligne d'une grille à trous : seuls les dessins comptent", async ({ page }) => {
    await page.goto("/?vue=tablette#" + HOLES + "&carton=1");
    await expect(page.locator('#playCard [data-role="card"]')).toBeVisible();
    const cells = await cardCells(page.locator("#playCard"));
    const row = cells.slice(0, 5).flatMap((p, i) => (p === null ? [] : [i]));
    expect(row.length).toBeLessThan(5);
    for (const i of row) await page.locator(`#playCard [data-cell="${i}"]`).click();
    await expect(page.locator("#playWin")).toBeVisible();
  });

  test("« Enlever les jetons » demande confirmation", async ({ page }) => {
    await page.goto("/?vue=tablette#" + GAME + "&carton=4");
    await page.locator('#playCard [data-cell="0"]').click();
    await page.getByRole("button", { name: /Enlever les jetons/ }).click();
    await expect(marks(page)).toHaveCount(1);
    await page.getByRole("button", { name: /Touche encore/ }).click();
    await expect(marks(page)).toHaveCount(0);
  });

  test("indication de victoire désactivée : pas de « Loto ! » même avec une ligne", async ({ page }) => {
    await page.goto("/?vue=tablette#" + GAME + "&victoire=0&carton=1");
    for (const i of [0, 1, 2]) await page.locator(`#playCard [data-cell="${i}"]`).click();
    await expect(marks(page)).toHaveCount(3);
    await expect(page.locator("#playWin")).toBeHidden();
    await expect(page.locator('#playCard [data-role="win"]')).toHaveCount(0);
  });

  test("« Au hasard » choisit un carton pour l'élève", async ({ page }) => {
    await page.goto("/?vue=tablette#" + GAME);
    await page.getByRole("button", { name: /Au hasard/ }).click();
    await expect(page.locator('#playCard [data-role="card"]')).toBeVisible();
    const carton = Number((await hashParams(page)).carton);
    expect(carton).toBeGreaterThanOrEqual(1);
    expect(carton).toBeLessThanOrEqual(12);
    await expect(page.locator('#playCard [data-role="number"]')).toHaveText(`n° ${carton}`);
  });

  test("carton attribué au hasard : pas de choix, et la tablette garde son carton", async ({ page }) => {
    const link = "/?vue=tablette#" + GAME + "&tablette=hasard";
    await page.goto(link);
    await expect(page.locator('#playCard [data-role="card"]')).toBeVisible();
    await expect(page.locator("#pick")).toBeHidden();
    await expect(page.getByRole("button", { name: /Changer de carton/ })).toBeHidden();
    const carton = (await hashParams(page)).carton;
    expect(Number(carton)).toBeGreaterThanOrEqual(1);
    // Rouvrir le lien du QR code (sans numéro) redonne le même carton sur cette tablette.
    await page.goto("about:blank");
    await page.goto(link);
    await expect(page.locator('#playCard [data-role="card"]')).toBeVisible();
    expect((await hashParams(page)).carton).toBe(carton);
  });

  test("carton attribué au hasard : les tablettes ne tombent pas toutes sur le même", async ({ browser }) => {
    const numbers = new Set();
    for (let i = 0; i < 8; i++) {
      const context = await browser.newContext(); // une tablette = un navigateur
      await blockAnalytics(context);
      const page = await context.newPage();
      await page.goto("/?vue=tablette#" + GAME.replace("cartons=12", "cartons=99") + "&tablette=hasard");
      await expect(page.locator('#playCard [data-role="card"]')).toBeVisible();
      numbers.add((await hashParams(page)).carton);
      await context.close();
    }
    expect(numbers.size).toBeGreaterThan(1);
  });

  test("changer de carton", async ({ page }) => {
    await page.goto("/?vue=tablette#" + GAME + "&carton=4");
    await page.getByRole("button", { name: /Changer de carton/ }).click();
    await expect(page.locator(".pick-number")).toHaveCount(12);
    expect((await hashParams(page)).carton).toBeUndefined();
  });
});
