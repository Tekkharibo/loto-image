// Cartons : chaque carton est une grille lignes × colonnes où `filled` cases portent un dessin du thème
// et les autres restent vides, comme sur un carton de loto traditionnel.
// Tout découle de la partie (thème, grille, nombre de dessins, code) : le carton n° 12 est le même partout,
// quel que soit le nombre de cartons demandés.
import { THEMES } from "./data/themes.js";
import { cardsKey } from "./state.js";
import { seeded, shuffled } from "./random.js";

const range = (n) => Array.from({ length: n }, (_, i) => i);

// Emplacements des dessins : répartis le plus également possible entre les lignes, et dans chaque ligne,
// placés de préférence dans les colonnes les moins remplies (pas de colonne vide si c'est évitable).
export function placeSlots(rows, cols, filled, rand) {
  const perRow = range(rows).map(() => Math.floor(filled / rows));
  for (const r of shuffled(range(rows), rand).slice(0, filled % rows)) perRow[r]++;
  const colCount = new Array(cols).fill(0);
  const slots = [];
  for (let r = 0; r < rows; r++) {
    const order = shuffled(range(cols), rand).sort((a, b) => colCount[a] - colCount[b]);
    const chosen = order.slice(0, perRow[r]).sort((a, b) => a - b);
    for (const c of chosen) {
      colCount[c]++;
      slots.push(r * cols + c);
    }
  }
  return slots;
}

// Cartons 1 à `count` : { number, cells } où cells[i] est l'indice du dessin dans le thème, ou null (case vide).
// Deux cartons n'ont jamais exactement les mêmes dessins (tant que c'est possible).
export function buildCards(game, count = game.count) {
  const { rows, cols, filled } = game;
  const pool = range(THEMES[game.theme].pictures.length);
  const rand = seeded(cardsKey(game));
  const seen = new Set();
  const cards = [];
  for (let number = 1; number <= count; number++) {
    let picks;
    for (let attempt = 0; attempt < 50; attempt++) {
      picks = shuffled(pool, rand).slice(0, filled);
      const signature = picks.slice().sort((a, b) => a - b).join(",");
      if (!seen.has(signature)) {
        seen.add(signature);
        break;
      }
    }
    const cells = new Array(rows * cols).fill(null);
    placeSlots(rows, cols, filled, rand).forEach((slot, i) => (cells[slot] = picks[i]));
    cards.push({ number, cells });
  }
  return cards;
}

export const buildCard = (game, number) => buildCards(game, number)[number - 1];
