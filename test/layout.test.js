import { describe, expect, it } from "vitest";
import { buildCards } from "../src/cards.js";
import { A4, layoutCard, layoutPrintPages } from "../src/layout.js";
import { sanitize } from "../src/state.js";

const area = (box) => box.w * box.h;

describe("mise en page d'un carton", () => {
  for (const [shape, perPage] of [
    [{ rows: 3, cols: 3, filled: 9 }, 1],
    [{ rows: 3, cols: 3, filled: 9 }, 4],
    [{ rows: 2, cols: 5, filled: 7 }, 2],
    [{ rows: 4, cols: 4, filled: 16 }, 1],
  ]) {
    it(`${shape.rows}×${shape.cols}, ${perPage} par page : les dessins occupent l'essentiel de leur case`, () => {
      const game = sanitize({ theme: "noel", ...shape });
      const [page] = layoutPrintPages(game, buildCards(game), perPage);
      for (const { layout } of page) {
        for (const cell of layout.cells.filter((c) => !c.blank)) {
          const square = Math.min(cell.w, cell.h) ** 2;
          expect(cell.art.size ** 2 / square).toBeGreaterThan(0.7);
        }
        // La grille remplit le carton : au moins 70 % de la surface.
        const cells = layout.cells;
        const grid = (Math.max(...cells.map((c) => c.x + c.w)) - Math.min(...cells.map((c) => c.x))) * (Math.max(...cells.map((c) => c.y + c.h)) - Math.min(...cells.map((c) => c.y)));
        expect(grid / area(layout)).toBeGreaterThan(0.7);
      }
    });
  }

  it("le mot sous le dessin reste dans la case", () => {
    const game = sanitize({ theme: "noel", labels: true });
    const card = buildCards(game)[0];
    const layout = layoutCard(game, card, { w: A4.w, h: A4.h });
    for (const cell of layout.cells.filter((c) => !c.blank)) {
      expect(cell.art.cy + cell.art.size / 2).toBeLessThanOrEqual(cell.label.y - cell.label.h / 2 + 1e-9);
      expect(cell.label.y + cell.label.h / 2).toBeLessThanOrEqual(cell.y + cell.h);
    }
  });
});
