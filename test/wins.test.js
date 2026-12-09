import { describe, expect, it } from "vitest";
import { alignments, checkCard, describeLine, winningCells, wins } from "../src/wins.js";

// Carton 3 × 3 plein : dessins 0 à 8 dans l'ordre.
const full = { cells: [0, 1, 2, 3, 4, 5, 6, 7, 8] };
const grid = { rows: 3, cols: 3 };
const on = (...cells) => (i) => cells.includes(i);

describe("alignements", () => {
  it("lignes, colonnes et diagonales sur une grille carrée", () => {
    const kinds = alignments(3, 3).map((a) => a.kind);
    expect(kinds.filter((k) => k === "ligne")).toHaveLength(3);
    expect(kinds.filter((k) => k === "colonne")).toHaveLength(3);
    expect(kinds.filter((k) => k === "diagonale")).toHaveLength(2);
  });

  it("pas de diagonale sur une grille rectangulaire", () => {
    expect(alignments(2, 5).some((a) => a.kind === "diagonale")).toBe(false);
  });
});

describe("vérification d'un carton", () => {
  it("une ligne complète", () => {
    const result = checkCard(full, grid, on(3, 4, 5));
    expect(result.lines.map(describeLine)).toEqual(["Ligne 2"]);
    expect(wins("ligne", result)).toBe(true);
    expect(wins("colonne", result)).toBe(false);
    expect(wins("plein", result)).toBe(false);
  });

  it("une colonne et une diagonale", () => {
    expect(wins("colonne", checkCard(full, grid, on(1, 4, 7)))).toBe(true);
    expect(wins("diagonale", checkCard(full, grid, on(2, 4, 6)))).toBe(true);
  });

  it("carton plein", () => {
    const result = checkCard(full, grid, () => true);
    expect(result.full).toBe(true);
    expect(wins("plein", result)).toBe(true);
    expect(winningCells(full, result).size).toBe(9);
  });

  it("les cases vides ne comptent pas, une ligne sans dessin ne gagne pas", () => {
    // 2 × 3 : ligne 1 = [0, vide, 1], ligne 2 entièrement vide.
    const card = { cells: [0, null, 1, null, null, null] };
    const result = checkCard(card, { rows: 2, cols: 3 }, on(0, 2));
    expect(result.lines.map(describeLine)).toEqual(["Ligne 1", "Colonne 1", "Colonne 3"]);
    expect(result.full).toBe(true);
    expect(checkCard(card, { rows: 2, cols: 3 }, on()).lines).toEqual([]);
  });

  it("liste les cases manquantes", () => {
    expect(checkCard(full, grid, on(0, 1, 2)).missing).toEqual([3, 4, 5, 6, 7, 8]);
  });
});
