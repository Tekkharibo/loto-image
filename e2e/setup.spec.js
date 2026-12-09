import { expect, test } from "@playwright/test";
import { cardCells, GAME, hashParams } from "./helpers.js";

test.describe("Réglages", () => {
  test("première visite : une partie complète est écrite dans le lien", async ({ page }) => {
    await page.goto("/");
    await expect(page.locator("#preview svg").first()).toBeVisible();
    const params = await hashParams(page);
    expect(params.theme).toBe("noel");
    expect(params.grille).toBe("3x3");
    expect(params.code).toMatch(/^[A-Z0-9]{4}$/);
  });

  test("choisir un thème et une grille met à jour le lien et l'aperçu", async ({ page }) => {
    await page.goto("/#" + GAME);
    await page.getByRole("button", { name: /Halloween/ }).click();
    await page.getByRole("button", { name: "4 × 4" }).click();
    const params = await hashParams(page);
    expect(params).toMatchObject({ theme: "halloween", grille: "4x4", dessins: "16" });
    const card = page.locator('#preview [data-role="card"]').first();
    await expect(card.locator('[data-role="title"]')).toHaveText("Loto Halloween");
    expect(await cardCells(card)).toHaveLength(16);
  });

  test("grille à trous : 2 × 5 avec 7 dessins, 3 cases vides par carton", async ({ page }) => {
    await page.goto("/#" + GAME);
    await page.getByRole("button", { name: "2 × 5 à trous" }).click();
    expect(await hashParams(page)).toMatchObject({ grille: "2x5", dessins: "7" });
    const cards = page.locator('#preview [data-role="card"]');
    await expect(cards.first()).toBeVisible();
    for (let i = 0; i < 2; i++) {
      const cells = await cardCells(cards.nth(i));
      expect(cells).toHaveLength(10);
      expect(cells.filter((c) => c === null)).toHaveLength(3);
    }
    // Le nombre de dessins se règle aussi à la main.
    await page.locator("#filled").selectOption("5");
    await expect.poll(async () => (await cardCells(cards.first())).filter((x) => x === null).length).toBe(5);
  });

  test("même lien, mêmes cartons ; autre code, autres cartons", async ({ page }) => {
    await page.goto("/#" + GAME);
    const card = page.locator('#preview [data-role="card"]').first();
    await expect(card).toBeVisible();
    const first = await cardCells(card);
    await page.goto("about:blank");
    await page.goto("/#" + GAME);
    await expect(card).toBeVisible();
    expect(await cardCells(card)).toEqual(first);

    await page.locator("#code").fill("AUTRE");
    await expect.poll(async () => (await hashParams(page)).code).toBe("AUTRE");
    await expect.poll(() => cardCells(card)).not.toEqual(first);
  });

  test("« Nouveau » tire un autre code", async ({ page }) => {
    await page.goto("/#" + GAME);
    await page.getByRole("button", { name: /Nouveau/ }).click();
    expect((await hashParams(page)).code).not.toBe("TEST");
  });

  test("la diagonale n'est proposée que sur une grille carrée", async ({ page }) => {
    await page.goto("/#" + GAME);
    await expect(page.locator('#rule option[value="diagonale"]')).toHaveCount(1);
    await page.getByRole("button", { name: "2 × 5 à trous" }).click();
    await expect(page.locator('#rule option[value="diagonale"]')).toHaveCount(0);
  });

  test("les liens des modes reprennent la partie", async ({ page }) => {
    await page.goto("/#" + GAME);
    await expect(page.locator("#openTeacher")).toHaveAttribute("href", /\?vue=enseignant#theme=noel&grille=3x3.*code=TEST/);
    await expect(page.locator("#openBoard")).toHaveAttribute("href", /\?vue=tbi#theme=noel/);
  });

  test("réglages des tablettes : choix du carton et indication de victoire, dans le lien du QR code", async ({ page }) => {
    await page.goto("/#" + GAME);
    expect(await hashParams(page)).toMatchObject({ victoire: "1", tablette: "choix" });
    await page.locator("#tabletPick").selectOption("hasard");
    await page.locator("#winHint").uncheck();
    expect(await hashParams(page)).toMatchObject({ victoire: "0", tablette: "hasard" });
    await expect(page.locator("#pickHint")).toHaveText(/même carton/);
    await page.getByRole("button", { name: /Tablettes \(QR code\)/ }).click();
    await expect(page.locator("#qrUrl")).toHaveText(/victoire=0&tablette=hasard/);
  });

  test("QR code des tablettes", async ({ page }) => {
    await page.goto("/#" + GAME);
    await page.getByRole("button", { name: /Tablettes \(QR code\)/ }).click();
    await expect(page.locator("#qrOverlay")).toBeVisible();
    await expect(page.locator("#qrImage svg path")).toHaveCount(1);
    await expect(page.locator("#qrUrl")).toHaveText(/\?vue=tablette#theme=noel.*code=TEST/);
    await page.keyboard.press("Escape");
    await expect(page.locator("#qrOverlay")).toBeHidden();
  });

  test("cartons par page et nombre de cartons", async ({ page }) => {
    await page.goto("/#" + GAME);
    await page.locator("#perPage").selectOption("4");
    await expect(page.locator("#preview > svg")).toHaveCount(3);
    await page.locator("#count").fill("5");
    await page.locator("#count").press("Tab");
    await expect(page.locator("#preview > svg")).toHaveCount(2);
    expect((await hashParams(page)).cartons).toBe("5");
  });
});
