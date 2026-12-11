import { readFile } from "node:fs/promises";
import { PHOTOS } from "../src/data/photos.js";
import { THEMES } from "../src/data/themes.js";
import { pictureFile } from "../src/picture.js";
import { GAME, expect, hashParams, test } from "./helpers.js";

const PHOTO_GAME = GAME + "&images=photo";
const noelPhotos = THEMES.noel.pictures.filter(([p]) => Object.hasOwn(PHOTOS, pictureFile(p))).length;

test.describe("Photos", () => {
  test("emoji par défaut : pas de photo, pas de crédits", async ({ page }) => {
    await page.goto("/#" + GAME);
    await expect(page.locator("#style")).toHaveValue("emoji");
    await expect(page.locator("#photoCredits")).toBeHidden();
    await expect(page.locator('#preview image[data-role="emoji"]').first()).toBeAttached();
    await expect(page.locator('#preview image[data-role="photo"]')).toHaveCount(0);
  });

  test("choisir « Photos » : le lien le retient, les crédits apparaissent", async ({ page }) => {
    test.skip(noelPhotos === 0, "aucune photo pour le thème Noël");
    await page.goto("/#" + GAME);
    await page.locator("#style").selectOption("photo");
    expect((await hashParams(page)).images).toBe("photo");
    await expect(page.locator('#preview image[data-role="photo"]').first()).toHaveAttribute("href", /^photos\/couleur\/.+\.jpg$/);
    await expect(page.locator("#photoCredits")).toBeVisible();
    await expect(page.locator("#photoCreditsList li")).toHaveCount(noelPhotos);
    await page.locator("#blackWhite").check();
    await expect(page.locator('#preview image[data-role="photo"]').first()).toHaveAttribute("href", /^photos\/nb\/.+\.jpg$/);
  });

  test("tablette et enseignant affichent les photos, et elles se chargent", async ({ page }) => {
    test.skip(noelPhotos === 0, "aucune photo pour le thème Noël");
    await page.goto("/?vue=tablette#" + PHOTO_GAME + "&carton=1");
    const photo = page.locator('#playCard image[data-role="photo"]').first();
    await expect(photo).toBeAttached();
    const response = await page.request.get(await photo.getAttribute("href"));
    expect(response.ok()).toBe(true);
    expect(response.headers()["content-type"]).toMatch(/image\/jpeg/);

    await page.goto("/?vue=enseignant#" + PHOTO_GAME);
    await expect(page.locator('#teacherPool img[src^="photos/couleur/"]')).toHaveCount(noelPhotos);
    await page.locator("#teacherDraw").click();
    const current = page.locator("#teacherCurrent img");
    await expect(current).toHaveJSProperty("complete", true);
    expect(await current.evaluate((img) => img.naturalWidth)).toBeGreaterThan(0);
  });

  test("PDF des cartons en photos", async ({ page }) => {
    test.skip(noelPhotos === 0, "aucune photo pour le thème Noël");
    await page.goto("/#" + PHOTO_GAME);
    const [download] = await Promise.all([page.waitForEvent("download"), page.getByRole("button", { name: /Cartons \(PDF\)/ }).click()]);
    const bytes = await readFile(await download.path());
    expect(bytes.subarray(0, 5).toString()).toBe("%PDF-");
    // Les photos sont incluses en JPEG (DCTDecode).
    expect(bytes.toString("latin1")).toMatch(/\/DCTDecode/);
    await expect(page.locator("#status")).toHaveText(/PDF prêt/);
  });
});
