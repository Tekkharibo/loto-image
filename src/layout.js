// Mise en page calculée en JS (unités libres : mm pour l'impression, pixels à l'écran), rendue en SVG par render.js.
// Fonctions pures, testables sans navigateur.
import { THEMES } from "./data/themes.js";

export const A4 = { w: 210, h: 297 };

// Proportions extrêmes d'une case (largeur / hauteur) : au-delà, la grille est centrée plutôt qu'étirée.
const MAX_STRETCH = 1.5;
// Part de la hauteur de case réservée au mot, quand il est écrit sous le dessin.
const LABEL_SHARE = 0.2;

// Carton dans une boîte w × h : bandeau fin (titre, code, numéro), puis grille qui occupe toute la place restante.
// Les cases s'étirent pour remplir le carton (jusqu'à MAX_STRETCH) et le dessin remplit sa case :
// les images sont aussi grandes que possible, même sur une petite grille 3 × 3.
export function layoutCard(game, card, { w, h }) {
  const theme = THEMES[game.theme];
  const pad = Math.min(w, h) * 0.03;
  const headerH = Math.min(h * 0.1, w * 0.075);
  const gap = pad * 0.4;
  const availW = w - 2 * pad;
  const availH = h - 2 * pad - headerH - gap;
  let cw = availW / game.cols;
  let ch = availH / game.rows;
  if (cw > ch * MAX_STRETCH) cw = ch * MAX_STRETCH;
  if (ch > cw * MAX_STRETCH) ch = cw * MAX_STRETCH;
  const x0 = (w - cw * game.cols) / 2;
  const y0 = pad + headerH + gap + (availH - ch * game.rows) / 2;
  const inset = Math.min(cw, ch) * 0.03;
  const labelH = game.labels ? ch * LABEL_SHARE : 0;
  // Zone du dessin dans la case (hors marge et hors mot) ; le dessin est carré, aussi grand que la zone le permet.
  const zoneW = cw - 2 * inset;
  const zoneH = ch - 2 * inset - labelH;
  const size = Math.min(zoneW, zoneH) * (game.style === "photo" ? 0.97 : 0.9);
  const cells = card.cells.map((p, i) => {
    const r = Math.floor(i / game.cols);
    const c = i % game.cols;
    const x = x0 + c * cw;
    const y = y0 + r * ch;
    const cell = { index: i, x, y, w: cw, h: ch, inset };
    if (p === null) return { ...cell, blank: true };
    const [picture, word] = theme.pictures[p];
    return {
      ...cell,
      pictureIndex: p,
      picture,
      word,
      art: { cx: x + cw / 2, cy: y + inset + zoneH / 2, size },
      // Zone de l'image dans la case (au-dessus du mot) : une photo s'y recadre pour la remplir.
      zone: { x: x + inset, y: y + inset, w: zoneW, h: zoneH },
      label: labelH ? { x: x + cw / 2, y: y + ch - inset - labelH / 2, h: labelH, w: zoneW } : null,
    };
  });
  return {
    w,
    h,
    pad,
    header: { y: pad + headerH / 2, size: headerH * 0.66, title: `Loto ${theme.name}`, number: card.number, code: game.code },
    grid: { x: x0, y: y0, w: cw * game.cols, h: ch * game.rows },
    cells,
  };
}

// Hauteur « naturelle » d'un carton de largeur w (cases carrées, ou un peu plus hautes avec le mot), pour l'écran.
export function naturalHeight(game, w) {
  const pad = w * 0.03;
  const header = w * 0.075;
  const cw = (w - 2 * pad) / game.cols;
  return cw * game.rows * (game.labels ? 1.25 : 1) + header + pad * 2.4;
}

// Emplacements des cartons sur une page A4 : 1 (page entière), 2 (demi-pages) ou 4 (quarts).
export function printSlots(perPage) {
  const { w, h } = A4;
  if (perPage === 1) return [{ x: 0, y: 0, w, h }];
  if (perPage === 2) return [0, 1].map((i) => ({ x: 0, y: (i * h) / 2, w, h: h / 2 }));
  return [0, 1, 2, 3].map((i) => ({ x: (i % 2) * (w / 2), y: Math.floor(i / 2) * (h / 2), w: w / 2, h: h / 2 }));
}

export const PER_PAGE = [1, 2, 4];

// Pages de cartons à imprimer : chaque page = liste de { x, y, layout }.
export function layoutPrintPages(game, cards, perPage) {
  const slots = printSlots(perPage);
  const margin = perPage === 4 ? 4 : 6;
  const pages = [];
  cards.forEach((card, i) => {
    if (i % perPage === 0) pages.push([]);
    const slot = slots[i % perPage];
    const box = { w: slot.w - 2 * margin, h: slot.h - 2 * margin };
    pages.at(-1).push({ x: slot.x + margin, y: slot.y + margin, layout: layoutCard(game, card, box) });
  });
  return pages;
}

// Planche des dessins à découper (tirage avec un sac) : tous les dessins du thème, 6 par ligne.
export function layoutPictureSheet(game) {
  const theme = THEMES[game.theme];
  const cols = 6;
  const rows = Math.ceil(theme.pictures.length / cols);
  const top = 22;
  const margin = 8;
  const cw = (A4.w - 2 * margin) / cols;
  const ch = Math.min(cw * 1.2, (A4.h - top - margin) / rows);
  return {
    title: `Loto ${theme.name} — dessins à découper`,
    cells: theme.pictures.map(([picture, word], i) => ({
      x: margin + (i % cols) * cw,
      y: top + Math.floor(i / cols) * ch,
      w: cw,
      h: ch,
      picture,
      word,
    })),
  };
}
