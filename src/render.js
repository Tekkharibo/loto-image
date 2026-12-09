// Rendu SVG des cartons et des planches (voir layout.js) : le même SVG sert à l'aperçu, à la tablette,
// à la vérification par l'enseignant et au PDF.
import { THEMES } from "./data/themes.js";
import { A4 } from "./layout.js";
import { pictureUrl } from "./picture.js";

const NS = "http://www.w3.org/2000/svg";
const FONT = "Andika, sans-serif";
const INK = "#1d1d1f";
const WIN = "#f2b705";
const CHECK = "#1b873f";

export function el(tag, attrs = {}, ...children) {
  const node = document.createElementNS(NS, tag);
  for (const [k, v] of Object.entries(attrs)) if (v !== undefined && v !== null && v !== false) node.setAttribute(k, v);
  node.append(...children);
  return node;
}

const text = (content, x, y, size, attrs = {}) =>
  el("text", { x, y, "font-size": size, "font-family": FONT, "text-anchor": "middle", "dominant-baseline": "central", fill: INK, ...attrs }, content);

// Taille du mot pour qu'il tienne dans la case (largeur moyenne d'un caractère ≈ 0,52 em).
const wordSize = (word, width, max) => Math.min(max, (width * 0.92) / (word.length * 0.52));

// Carton en <g> (coordonnées du carton). Options :
// - marks     : cases avec un jeton (tablette)
// - checked   : cases dont le dessin est sorti (vérification)
// - highlight : cases d'un alignement gagnant
export function cardGroup(layout, game, { marks, checked, highlight, x = 0, y = 0 } = {}) {
  const theme = THEMES[game.theme];
  const bw = game.blackWhite;
  const accent = bw ? INK : theme.accent;
  const { w, h, pad, header, cells } = layout;
  const g = el("g", { transform: x || y ? `translate(${x} ${y})` : null, "data-role": "card", "data-number": header.number });
  const radius = Math.min(w, h) * 0.03;
  g.append(
    el("rect", { width: w, height: h, rx: radius, fill: bw ? "#fff" : theme.bg[1], stroke: accent, "stroke-width": Math.max(0.5, pad * 0.12) }),
    text(header.title, pad * 1.4, header.y, header.size, { "text-anchor": "start", "font-weight": 700, fill: accent, "data-role": "title" }),
    text(`n° ${header.number}`, w - pad * 1.4, header.y, header.size, { "text-anchor": "end", "font-weight": 700, fill: accent, "data-role": "number" }),
    text(header.code, w / 2, header.y, header.size * 0.42, { fill: "#777", "data-role": "code" })
  );
  for (const cell of cells) {
    const c = el("g", { "data-cell": cell.index, "data-picture": cell.blank ? null : cell.pictureIndex, "data-marked": marks?.has(cell.index) ? "1" : null });
    const inset = cell.w * 0.035;
    const box = { x: cell.x + inset, y: cell.y + inset, width: cell.w - 2 * inset, height: cell.h - 2 * inset, rx: cell.w * 0.08 };
    if (cell.blank) {
      // Case vide : teintée, comme les cases colorées d'un carton de loto.
      c.setAttribute("data-blank", "1");
      c.append(el("rect", { ...box, fill: bw ? "#e6e6e6" : theme.bg[0], stroke: bw ? "#999" : accent, "stroke-opacity": 0.35, "stroke-width": cell.w * 0.012 }));
      g.append(c);
      continue;
    }
    const win = highlight?.has(cell.index);
    c.append(el("rect", { ...box, fill: "#fff", stroke: win ? WIN : bw ? INK : "#5b5b66", "stroke-width": cell.w * (win ? 0.06 : 0.015), "data-role": win ? "win" : null }));
    const size = cell.w * (game.labels ? 0.62 : 0.74);
    const cx = cell.x + cell.w / 2;
    const cy = game.labels ? cell.y + cell.w * 0.44 : cell.y + cell.h / 2;
    c.append(el("image", { href: pictureUrl(cell.picture, bw), x: cx - size / 2, y: cy - size / 2, width: size, height: size }));
    if (game.labels) c.append(text(cell.word, cx, cell.y + cell.h - cell.w * 0.17, wordSize(cell.word, cell.w, cell.w * 0.15), { "data-role": "word" }));
    if (checked?.has(cell.index)) {
      c.append(el("circle", { cx, cy, r: cell.w * 0.4, fill: CHECK, "fill-opacity": 0.18, stroke: CHECK, "stroke-width": cell.w * 0.04, "data-role": "check" }));
    }
    if (marks?.has(cell.index)) {
      // Jeton posé sur le dessin, translucide pour qu'on le voie encore.
      c.append(el("circle", { cx, cy, r: cell.w * 0.36, fill: accent, "fill-opacity": 0.5, stroke: accent, "stroke-width": cell.w * 0.03, "data-role": "mark" }));
    }
    g.append(c);
  }
  return g;
}

// Carton seul, à la taille de son conteneur (tablette, vérification).
export function renderCard(layout, game, options) {
  return el("svg", { xmlns: NS, viewBox: `0 0 ${layout.w} ${layout.h}`, width: "100%", height: "100%", class: "card-svg" }, cardGroup(layout, game, options));
}

const page = (...children) =>
  el("svg", { xmlns: NS, viewBox: `0 0 ${A4.w} ${A4.h}`, width: "210mm", height: "297mm" }, el("rect", { width: A4.w, height: A4.h, fill: "#fff" }), ...children);
const cutLine = (x1, y1, x2, y2) => el("line", { x1, y1, x2, y2, stroke: "#aaa", "stroke-width": 0.3, "stroke-dasharray": "2 1.5", "data-role": "cut" });

// Page A4 de cartons (layoutPrintPages), avec les traits de coupe.
export function renderPrintPage(items, game, perPage) {
  const svg = page(...items.map(({ x, y, layout }) => cardGroup(layout, game, { x, y })));
  if (perPage >= 2) svg.append(cutLine(0, A4.h / 2, A4.w, A4.h / 2));
  if (perPage === 4) svg.append(cutLine(A4.w / 2, 0, A4.w / 2, A4.h));
  return svg;
}

// Planche des dessins à découper (layoutPictureSheet).
export function renderPictureSheet(sheet, game) {
  const accent = game.blackWhite ? INK : THEMES[game.theme].accent;
  const svg = page(text(sheet.title, A4.w / 2, 12, 7, { fill: accent, "font-weight": 700 }));
  for (const cell of sheet.cells) {
    const size = cell.w * 0.6;
    const cx = cell.x + cell.w / 2;
    svg.append(
      el("rect", { x: cell.x, y: cell.y, width: cell.w, height: cell.h, fill: "none", stroke: "#aaa", "stroke-width": 0.3, "stroke-dasharray": "2 1.5" }),
      el("image", { href: pictureUrl(cell.picture, game.blackWhite), x: cx - size / 2, y: cell.y + cell.h * 0.1, width: size, height: size }),
      text(cell.word, cx, cell.y + cell.h * 0.84, wordSize(cell.word, cell.w, 5))
    );
  }
  return svg;
}
