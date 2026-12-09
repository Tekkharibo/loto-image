// Mémoire du navigateur (confort uniquement : la partie elle-même voyage dans le lien).
// localStorage peut être inaccessible (navigation privée, données bloquées) : rien n'est alors mémorisé.
import { PER_PAGE } from "./layout.js";
import { sanitize } from "./state.js";

export const storage = (() => {
  try {
    const s = window.localStorage;
    s.getItem("loto-image:test");
    return s;
  } catch (_) {
    return { getItem: () => null, setItem: () => {}, removeItem: () => {} };
  }
})();

const read = (key) => {
  try {
    return JSON.parse(storage.getItem(key));
  } catch (_) {
    return null;
  }
};
const write = (key, value) => {
  try {
    storage.setItem(key, JSON.stringify(value));
  } catch (_) {}
};

const GAME = "loto-image:partie";
export const loadGame = () => {
  const saved = read(GAME);
  return saved ? sanitize(saved) : null;
};
export const saveGame = (game) => write(GAME, game);

const PREFS = "loto-image:preferences";
// Préférences validées une à une : une valeur abîmée (ancienne version, extension…) ne doit pas casser l'écran.
export const loadPrefs = () => {
  const saved = read(PREFS);
  const p = saved && typeof saved === "object" ? saved : {};
  return {
    perPage: PER_PAGE.includes(p.perPage) ? p.perPage : 2,
    voice: typeof p.voice === "boolean" ? p.voice : true,
  };
};
export const savePrefs = (prefs) => write(PREFS, prefs);

// Jetons posés sur un carton (tablette), par partie et numéro de carton.
const marksKey = (cardsKey, number) => `loto-image:jetons:${cardsKey}|${number}`;
export const loadMarks = (cardsKey, number) => {
  const list = read(marksKey(cardsKey, number));
  return new Set(Array.isArray(list) ? list.filter(Number.isInteger) : []);
};
export const saveMarks = (cardsKey, number, marks) => write(marksKey(cardsKey, number), [...marks]);

// Carton attribué au hasard à cette tablette (mode « hasard ») : le même à chaque ouverture du lien.
const assignedKey = (cardsKey) => `loto-image:carton:${cardsKey}`;
export const loadAssigned = (cardsKey) => {
  const n = read(assignedKey(cardsKey));
  return Number.isInteger(n) ? n : null;
};
export const saveAssigned = (cardsKey, number) => write(assignedKey(cardsKey), number);

// Tirage en cours, par thème et code.
const drawStoreKey = (drawKey) => `loto-image:tirage:${drawKey}`;
export const loadDrawText = (drawKey) => storage.getItem(drawStoreKey(drawKey)) ?? "";
export const saveDrawText = (drawKey, text) => {
  try {
    storage.setItem(drawStoreKey(drawKey), text);
  } catch (_) {}
};
