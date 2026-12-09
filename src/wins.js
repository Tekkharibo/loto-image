// Règles de victoire. Une case vide ne compte pas : une ligne est complète quand tous ses dessins sont sortis,
// et une ligne sans aucun dessin ne gagne jamais.
const range = (n) => Array.from({ length: n }, (_, i) => i);

// Alignements possibles d'une grille : lignes, colonnes, et diagonales si la grille est carrée.
export function alignments(rows, cols) {
  const list = [
    ...range(rows).map((r) => ({ kind: "ligne", index: r + 1, cells: range(cols).map((c) => r * cols + c) })),
    ...range(cols).map((c) => ({ kind: "colonne", index: c + 1, cells: range(rows).map((r) => r * cols + c) })),
  ];
  if (rows === cols) {
    list.push({ kind: "diagonale", index: 1, cells: range(rows).map((i) => i * cols + i) });
    list.push({ kind: "diagonale", index: 2, cells: range(rows).map((i) => i * cols + (cols - 1 - i)) });
  }
  return list;
}

// `isOn(i)` : la case i est cochée (jeton sur tablette, ou dessin sorti pour l'enseignant).
export function checkCard(card, { rows, cols }, isOn) {
  const withPicture = (cells) => cells.filter((i) => card.cells[i] !== null);
  const done = (cells) => cells.length > 0 && cells.every(isOn);
  const lines = alignments(rows, cols).filter((a) => done(withPicture(a.cells)));
  const all = withPicture(range(card.cells.length));
  return { lines, full: done(all), missing: all.filter((i) => !isOn(i)) };
}

// La règle de la partie est-elle remplie ?
export function wins(rule, result) {
  if (rule === "plein") return result.full;
  return result.lines.some((l) => l.kind === rule);
}

// Cases à mettre en valeur : les alignements complets (ou tout le carton s'il est plein).
export function winningCells(card, result) {
  if (result.full) return new Set(card.cells.flatMap((p, i) => (p === null ? [] : [i])));
  return new Set(result.lines.flatMap((l) => l.cells.filter((i) => card.cells[i] !== null)));
}

const LABELS = { ligne: "Ligne", colonne: "Colonne", diagonale: "Diagonale" };
export const describeLine = (line) => `${LABELS[line.kind]} ${line.index}`;
