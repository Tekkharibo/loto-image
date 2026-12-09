import { expect, test } from "@playwright/test";
import { cardCells, GAME, hashParams } from "./helpers.js";

test.describe("Mode enseignant", () => {
  test("tirer, annuler, et le tirage est dans le lien", async ({ page }) => {
    await page.goto("/?vue=enseignant#" + GAME);
    await expect(page.locator("#teacherCount")).toHaveText("0 / 33 dessins sortis");
    await page.getByRole("button", { name: /Tirer/ }).click();
    await page.getByRole("button", { name: /Tirer/ }).click();
    await expect(page.locator("#teacherCount")).toHaveText("2 / 33 dessins sortis");
    await expect(page.locator(".current-word")).not.toBeEmpty();
    expect((await hashParams(page)).tirage).toHaveLength(2);
    await expect(page.locator('.pool-item[aria-pressed="true"]')).toHaveCount(2);
    await page.getByRole("button", { name: /Annuler/ }).click();
    await expect(page.locator("#teacherCount")).toHaveText("1 / 33 dessins sortis");
  });

  test("le tirage survit au rechargement et se partage par le lien", async ({ page }) => {
    await page.goto("/?vue=enseignant#" + GAME + "&tirage=0ac");
    await expect(page.locator("#teacherCount")).toHaveText("3 / 33 dessins sortis");
    await expect(page.locator(".current-word")).toHaveText("ruban"); // dessin n° 12 (« c ») = 🎀
    await page.reload();
    await expect(page.locator("#teacherCount")).toHaveText("3 / 33 dessins sortis");
  });

  test("tirage à la main : un clic sort un dessin, un autre le rentre", async ({ page }) => {
    await page.goto("/?vue=enseignant#" + GAME);
    const sapin = page.locator('.pool-item[data-picture="0"]');
    await sapin.click();
    await expect(sapin).toHaveAttribute("aria-pressed", "true");
    await expect(page.locator(".current-word")).toHaveText("sapin");
    expect((await hashParams(page)).tirage).toBe("0");
    await sapin.click();
    await expect(sapin).toHaveAttribute("aria-pressed", "false");
  });

  test("« Recommencer » demande confirmation", async ({ page }) => {
    await page.goto("/?vue=enseignant#" + GAME + "&tirage=012");
    await page.getByRole("button", { name: /Recommencer/ }).click();
    await expect(page.locator("#teacherCount")).toHaveText("3 / 33 dessins sortis");
    await page.getByRole("button", { name: /Tout effacer/ }).click();
    await expect(page.locator("#teacherCount")).toHaveText("0 / 33 dessins sortis");
  });

  test("tous les dessins sortis : « Tirer » est désactivé", async ({ page }) => {
    const all = Array.from({ length: 33 }, (_, i) => i.toString(36)).join("");
    await page.goto("/?vue=enseignant#" + GAME + "&tirage=" + all);
    await expect(page.getByRole("button", { name: /Tirer/ })).toBeDisabled();
  });

  test("vérifier un carton : perdant puis gagnant", async ({ page }) => {
    // Dessins du carton n° 5, lus sur la tablette (même partie).
    await page.goto("/?vue=tablette#" + GAME + "&carton=5");
    await expect(page.locator('#playCard [data-role="card"]')).toBeVisible();
    const cells = await cardCells(page.locator("#playCard"));

    await page.goto("/?vue=enseignant#" + GAME);
    await page.locator("#verifyNumber").fill("5");
    await page.getByRole("button", { name: "Vérifier", exact: true }).click();
    await expect(page.locator("#verifyResult")).toHaveText(/Carton n° 5 : pas encore une ligne/);
    await expect(page.locator('#verifyCard [data-role="card"]')).toBeVisible();

    // On sort à la main les 3 dessins de la 2e ligne : le carton gagne, la vérification se met à jour seule.
    for (const p of cells.slice(3, 6)) await page.locator(`.pool-item[data-picture="${p}"]`).click();
    await expect(page.locator("#verifyResult")).toHaveText(/✅ Carton n° 5 gagnant \(Ligne 2\)/);
    await expect(page.locator('#verifyCard [data-role="check"]')).toHaveCount(3);
    await expect(page.locator('#verifyCard [data-role="win"]')).toHaveCount(3);
  });

  test("vérifier un numéro qui n'existe pas", async ({ page }) => {
    await page.goto("/?vue=enseignant#" + GAME);
    await page.locator("#verifyNumber").fill("40");
    await page.getByRole("button", { name: "Vérifier", exact: true }).click();
    await expect(page.locator("#verifyResult")).toHaveText(/choisis un numéro de 1 à 12/);
  });

  test("retour aux réglages avec la même partie", async ({ page }) => {
    await page.goto("/?vue=enseignant#" + GAME);
    await page.getByRole("link", { name: /Réglages/ }).click();
    await expect(page.locator("#setup")).toBeVisible();
    expect(await hashParams(page)).toMatchObject({ theme: "noel", code: "TEST" });
  });
});
