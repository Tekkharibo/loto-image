import { describe, expect, it } from "vitest";
import { buildCard, buildCards, placeSlots } from "../src/cards.js";
import { THEMES } from "../src/data/themes.js";
import { seeded } from "../src/random.js";
import { sanitize } from "../src/state.js";

const game = (over = {}) => sanitize({ theme: "noel", rows: 3, cols: 3, filled: 9, count: 30, code: "K3F9", ...over });
const pictures = (card) => card.cells.filter((c) => c !== null);

describe("cartons", () => {
  it("sont identiques pour la même partie (reproductibles)", () => {
    expect(buildCards(game())).toEqual(buildCards(game()));
  });

  it("changent avec le code de partie", () => {
    expect(buildCards(game({ code: "AAAA" }))).not.toEqual(buildCards(game({ code: "BBBB" })));
  });

  it("le carton n° 12 ne dépend pas du nombre de cartons demandés", () => {
    expect(buildCards(game({ count: 12 }))[11]).toEqual(buildCards(game({ count: 40 }))[11]);
    expect(buildCard(game(), 12)).toEqual(buildCards(game())[11]);
  });

  it("ont des dessins distincts sur un carton et jamais deux fois les mêmes dessins", () => {
    const cards = buildCards(game({ rows: 4, cols: 4, filled: 16, count: 99 }));
    const signatures = new Set();
    for (const card of cards) {
      const p = pictures(card);
      expect(new Set(p).size).toBe(16);
      signatures.add(p.slice().sort((a, b) => a - b).join());
    }
    expect(signatures.size).toBe(99);
  });

  it("grille à trous : 5 × 2 avec 7 dessins laisse 3 cases vides", () => {
    for (const card of buildCards(game({ rows: 2, cols: 5, filled: 7 }))) {
      expect(card.cells).toHaveLength(10);
      expect(pictures(card)).toHaveLength(7);
      const perRow = [0, 1].map((r) => card.cells.slice(r * 5, r * 5 + 5).filter((c) => c !== null).length);
      expect(perRow.sort()).toEqual([3, 4]);
    }
  });

  it("les cases vides changent de place d'un carton à l'autre", () => {
    const blanks = buildCards(game({ rows: 2, cols: 5, filled: 7 })).map((c) => c.cells.map((p) => (p === null ? 0 : 1)).join(""));
    expect(new Set(blanks).size).toBeGreaterThan(5);
  });

  it("loto traditionnel 3 × 9 avec 15 dessins : 5 par ligne, aucune colonne vide", () => {
    for (const card of buildCards(game({ theme: "animaux", rows: 3, cols: 9, filled: 15 }))) {
      for (let r = 0; r < 3; r++) expect(card.cells.slice(r * 9, r * 9 + 9).filter((c) => c !== null)).toHaveLength(5);
      for (let c = 0; c < 9; c++) expect([0, 1, 2].some((r) => card.cells[r * 9 + c] !== null)).toBe(true);
    }
  });
});

describe("placeSlots", () => {
  it("répartit les dessins également entre les lignes", () => {
    const slots = placeSlots(3, 4, 7, seeded("x"));
    const perRow = [0, 1, 2].map((r) => slots.filter((s) => Math.floor(s / 4) === r).length);
    expect(perRow.sort()).toEqual([2, 2, 3]);
  });
});

describe("thèmes", () => {
  it("ont entre 30 et 36 dessins, sans doublon, chacun avec un mot", () => {
    for (const [key, theme] of Object.entries(THEMES)) {
      expect(theme.pictures.length, key).toBeGreaterThanOrEqual(30);
      expect(theme.pictures.length, key).toBeLessThanOrEqual(36);
      expect(new Set(theme.pictures.map(([p]) => p)).size, key).toBe(theme.pictures.length);
      for (const [, word] of theme.pictures) expect(word.trim().length, key).toBeGreaterThan(0);
    }
  });
});
