// Partie : tous les réglages qui déterminent les cartons et la règle. Ils voyagent dans le lien de partage ;
// les mêmes réglages redonnent exactement les mêmes cartons sur n'importe quel appareil.
import { THEMES } from "./data/themes.js";

export const RULES = {
  ligne: "une ligne",
  colonne: "une colonne",
  diagonale: "une diagonale",
  plein: "carton plein",
};
export const LIMITS = { rows: [1, 6], cols: [2, 9], count: [1, 99] };
// Dessins jamais placés sur un carton : garde de la variété entre les cartons.
const SPARE = 4;

export const DEFAULTS = {
  theme: "noel",
  rows: 3,
  cols: 3,
  filled: 9,
  count: 30,
  code: "LOTO",
  labels: false,
  blackWhite: false,
  style: "emoji",
  rule: "ligne",
  winHint: true,
  pick: "choix",
};

// Apparence des dessins : emoji illustrés, ou vraies photos (l'emoji remplace une photo manquante).
export const STYLES = {
  emoji: "Dessins (emoji)",
  photo: "Photos",
};

// Tablette : l'élève choisit son numéro de carton, ou la tablette lui en attribue un au hasard.
export const PICKS = {
  choix: "L'élève choisit son carton",
  hasard: "Carton attribué au hasard",
};

export const CODE_PATTERN = /^[A-Z0-9]{1,8}$/;
const isInt = (v, [min, max]) => Number.isInteger(v) && v >= min && v <= max;

// Bornes du nombre de dessins par carton : au moins un par ligne, au plus le carton plein,
// et jamais plus que le thème ne permet de varier.
export function filledRange({ theme, rows, cols }) {
  const max = Math.min(rows * cols, THEMES[theme].pictures.length - SPARE);
  return [Math.min(rows, max), max];
}

// La diagonale n'existe que sur une grille carrée.
export const rulesFor = ({ rows, cols }) => Object.keys(RULES).filter((r) => r !== "diagonale" || rows === cols);

// Partie complète et cohérente à partir de valeurs non fiables (lien de partage, navigateur) :
// chaque valeur invalide ou absente prend sa valeur par défaut, puis les contraintes croisées sont appliquées.
export function sanitize(input) {
  const s = input && typeof input === "object" ? input : {};
  const game = {
    theme: Object.hasOwn(THEMES, s.theme) ? s.theme : DEFAULTS.theme,
    rows: isInt(s.rows, LIMITS.rows) ? s.rows : DEFAULTS.rows,
    cols: isInt(s.cols, LIMITS.cols) ? s.cols : DEFAULTS.cols,
    count: isInt(s.count, LIMITS.count) ? s.count : DEFAULTS.count,
    code: typeof s.code === "string" && CODE_PATTERN.test(s.code) ? s.code : DEFAULTS.code,
    labels: typeof s.labels === "boolean" ? s.labels : DEFAULTS.labels,
    blackWhite: typeof s.blackWhite === "boolean" ? s.blackWhite : DEFAULTS.blackWhite,
    style: Object.hasOwn(STYLES, s.style) ? s.style : DEFAULTS.style,
    winHint: typeof s.winHint === "boolean" ? s.winHint : DEFAULTS.winHint,
    pick: Object.hasOwn(PICKS, s.pick) ? s.pick : DEFAULTS.pick,
  };
  const [min, max] = filledRange(game);
  game.filled = Number.isInteger(s.filled) ? Math.max(min, Math.min(max, s.filled)) : max;
  game.rule = rulesFor(game).includes(s.rule) ? s.rule : "ligne";
  return game;
}

// Clé de la partie : identifie les cartons (et donc les jetons posés sur une tablette).
export const cardsKey = (g) => `${g.theme}|${g.rows}x${g.cols}|${g.filled}|${g.code}`;
// Clé du tirage : le tirage ne dépend que du thème et du code, pas de la forme des cartons.
export const drawKey = (g) => `${g.theme}|${g.code}`;
