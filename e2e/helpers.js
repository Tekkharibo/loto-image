// Outils communs aux tests navigateur.
import { test as base } from "@playwright/test";

export { expect } from "@playwright/test";

// Script de mesure d'audience bloqué : les tests ne comptent pas de visites et ne dépendent pas d'internet.
export const blockAnalytics = (context) => context.route("https://pulse.tkha.fr/**", (route) => route.abort());
export const test = base.extend({
  context: async ({ context }, use) => {
    await blockAnalytics(context);
    await use(context);
  },
});

export const GAME = "theme=noel&grille=3x3&dessins=9&cartons=12&code=TEST&mots=1&nb=0&regle=ligne";
export const HOLES = "theme=noel&grille=2x5&dessins=7&cartons=12&code=TEST&mots=0&nb=0&regle=ligne";

// Fragment de la page sous forme d'objet.
export const hashParams = async (page) => Object.fromEntries(new URLSearchParams((await page.evaluate(() => location.hash)).slice(1)));

// Dessins d'un carton affiché (indices dans le thème), cases vides = null.
export const cardCells = (locator) =>
  locator.locator("[data-cell]").evaluateAll((cells) => cells.map((c) => (c.dataset.picture === undefined ? null : Number(c.dataset.picture))));
