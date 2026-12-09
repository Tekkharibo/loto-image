import { hashParams, expect, test } from "./helpers.js";

test.describe("Lien de partage", () => {
  test("un lien abîmé est réparé avec les valeurs par défaut", async ({ page }) => {
    const errors = [];
    page.on("pageerror", (e) => errors.push(e.message));
    await page.goto("/#theme=inconnu&grille=99x0&dessins=abc&cartons=-1&code=%3Cb%3E&regle=n'importe");
    await expect(page.locator("#preview svg").first()).toBeVisible();
    expect(await hashParams(page)).toMatchObject({ theme: "noel", grille: "3x3", dessins: "9", cartons: "30", code: "LOTO", regle: "ligne" });
    expect(errors).toEqual([]);
  });

  test("la dernière partie est mémorisée quand le lien n'en contient pas", async ({ page }) => {
    await page.goto("/#theme=mer&grille=4x4&dessins=12&cartons=8&code=MER1&mots=0&nb=1&regle=plein");
    await expect(page.locator("#preview svg").first()).toBeVisible();
    await page.goto("/");
    await expect(page.locator("#preview svg").first()).toBeVisible();
    expect(await hashParams(page)).toMatchObject({ theme: "mer", grille: "4x4", dessins: "12", code: "MER1", nb: "1", regle: "plein" });
  });

  test("des préférences abîmées dans le navigateur ne cassent pas les réglages", async ({ page }) => {
    const errors = [];
    page.on("pageerror", (e) => errors.push(e.message));
    await page.goto("/");
    await page.evaluate(() => localStorage.setItem("loto-image:preferences", JSON.stringify({ perPage: 0, voice: "oui" })));
    await page.reload();
    await expect(page.locator("#preview svg").first()).toBeVisible();
    await expect(page.locator("#perPage")).toHaveValue("2");
    expect(errors).toEqual([]);
  });

  test("mesure d'audience : script présent, jamais appelé pendant les tests", async ({ page }) => {
    const reached = [];
    page.on("requestfinished", (r) => r.url().startsWith("https://pulse.tkha.fr/") && reached.push(r.url()));
    await page.goto("/");
    await expect(page.locator('script[src="https://pulse.tkha.fr/script.js"]')).toHaveAttribute("data-website-id", "891eb223-f56e-4dd5-ac35-6148cd454ffa");
    await expect(page.locator("#preview svg").first()).toBeVisible();
    expect(reached).toEqual([]);
  });

  test("aucun identifiant en double dans la page (les quatre modes la partagent)", async ({ page }) => {
    await page.goto("/");
    const duplicates = await page.evaluate(() => {
      const ids = [...document.querySelectorAll("[id]")].map((e) => e.id);
      return ids.filter((id, i) => ids.indexOf(id) !== i);
    });
    expect(duplicates).toEqual([]);
  });

  test("chaque mode s'ouvre sans erreur, même sans partie dans le lien", async ({ page }) => {
    const errors = [];
    page.on("pageerror", (e) => errors.push(e.message));
    for (const [vue, id] of [["enseignant", "teacher"], ["tbi", "board"], ["tablette", "tablet"]]) {
      await page.goto(`/?vue=${vue}`);
      await expect(page.locator(`#${id}`)).toBeVisible();
    }
    expect(errors).toEqual([]);
  });
});
