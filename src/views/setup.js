// Réglages : thème, forme des cartons, partie, impression PDF, accès aux modes de jeu.
// Chaque changement met à jour le lien (#…) et l'aperçu des pages A4.
import { buildCards } from "../cards.js";
import { PHOTOS } from "../data/photos.js";
import { THEME_GROUPS, THEMES } from "../data/themes.js";
import { replaceHash, viewUrl } from "../links.js";
import { layoutPictureSheet, layoutPrintPages } from "../layout.js";
import { buildPdf } from "../pdf.js";
import { randomCode } from "../random.js";
import { pictureFile } from "../picture.js";
import { renderPictureSheet, renderPrintPage } from "../render.js";
import { CODE_PATTERN, filledRange, LIMITS, PICKS, RULES, rulesFor, sanitize, STYLES } from "../state.js";
import { loadPrefs, saveGame, savePrefs } from "../storage.js";
import { $, copyText, h, showQr } from "../ui.js";

// Formes courantes ; « à trous » : certaines cases restent vides, comme un vrai carton de loto.
const PRESETS = [
  { label: "3 × 3", rows: 3, cols: 3, filled: 9 },
  { label: "4 × 4", rows: 4, cols: 4, filled: 16 },
  { label: "5 × 5", rows: 5, cols: 5, filled: 25 },
  { label: "2 × 5 à trous", rows: 2, cols: 5, filled: 7 },
  { label: "3 × 9 traditionnel", rows: 3, cols: 9, filled: 15 },
];
const range = ([min, max]) => Array.from({ length: max - min + 1 }, (_, i) => min + i);
const plural = (n, word) => `${n} ${word}${n > 1 ? "s" : ""}`;

export function startSetup(initial) {
  let game = initial;
  const prefs = loadPrefs();
  $("setup").hidden = false;

  // ---------- Contrôles ----------
  $("themes").replaceChildren(
    ...THEME_GROUPS.flatMap((group) => [
      h("span", { class: "themes-group" }, group.label),
      ...group.keys.map((key) =>
        h("button", { type: "button", class: "theme", dataset: { theme: key }, onclick: () => update({ theme: key }) }, `${THEMES[key].emoji} ${THEMES[key].name}`)
      ),
    ])
  );
  $("presets").replaceChildren(
    ...PRESETS.map((p) =>
      h("button", { type: "button", class: "preset", dataset: { preset: `${p.rows}x${p.cols}:${p.filled}` }, onclick: () => update({ rows: p.rows, cols: p.cols, filled: p.filled }) }, p.label)
    )
  );
  $("rows").replaceChildren(...range(LIMITS.rows).map((n) => h("option", { value: n }, n)));
  $("cols").replaceChildren(...range(LIMITS.cols).map((n) => h("option", { value: n }, n)));

  // Changer la grille d'un carton plein le garde plein ; sinon le nombre de dessins est seulement borné.
  function update(patch) {
    const wasFull = game.filled === game.rows * game.cols;
    const next = { ...game, ...patch };
    if (!("filled" in patch) && ("rows" in patch || "cols" in patch) && wasFull) next.filled = next.rows * next.cols;
    game = sanitize(next);
    render();
  }

  $("rows").onchange = (e) => update({ rows: Number(e.target.value) });
  $("cols").onchange = (e) => update({ cols: Number(e.target.value) });
  $("filled").onchange = (e) => update({ filled: Number(e.target.value) });
  $("count").onchange = (e) => {
    const n = Math.round(Number(e.target.value));
    update({ count: Math.max(LIMITS.count[0], Math.min(LIMITS.count[1], Number.isFinite(n) ? n : game.count)) });
  };
  $("style").replaceChildren(...Object.entries(STYLES).map(([value, label]) => h("option", { value }, label)));
  $("style").onchange = (e) => update({ style: e.target.value });
  $("labels").onchange = (e) => update({ labels: e.target.checked });
  $("blackWhite").onchange = (e) => update({ blackWhite: e.target.checked });
  $("rule").onchange = (e) => update({ rule: e.target.value });
  $("tabletPick").replaceChildren(...Object.entries(PICKS).map(([value, label]) => h("option", { value }, label)));
  $("tabletPick").onchange = (e) => update({ pick: e.target.value });
  $("winHint").onchange = (e) => update({ winHint: e.target.checked });
  $("code").oninput = (e) => {
    const code = e.target.value.toUpperCase().replace(/[^A-Z0-9]/g, "").slice(0, 8);
    e.target.value = code;
    if (CODE_PATTERN.test(code)) update({ code });
  };
  $("code").onblur = (e) => (e.target.value = game.code);
  $("newCode").onclick = () => update({ code: randomCode() });
  $("perPage").onchange = (e) => {
    prefs.perPage = Number(e.target.value);
    savePrefs(prefs);
    render();
  };

  // ---------- Aperçu paresseux ----------
  // Chaque page est d'abord une feuille vide, dessinée quand elle approche de l'écran (99 cartons = beaucoup d'images).
  let pages = [];
  const lazy = new IntersectionObserver(
    (entries) =>
      entries.forEach(({ isIntersecting, target }) => {
        if (!isIntersecting) return;
        lazy.unobserve(target);
        target.replaceWith(renderPrintPage(pages[target.dataset.page], game, prefs.perPage));
      }),
    { rootMargin: "100% 0px" }
  );
  const placeholder = (i) => {
    const svg = document.createElementNS("http://www.w3.org/2000/svg", "svg");
    for (const [k, v] of Object.entries({ viewBox: "0 0 210 297", width: "210mm", height: "297mm", "data-page": i })) svg.setAttribute(k, v);
    lazy.observe(svg);
    return svg;
  };

  function render() {
    for (const b of document.querySelectorAll(".theme")) b.setAttribute("aria-pressed", b.dataset.theme === game.theme);
    const shape = `${game.rows}x${game.cols}:${game.filled}`;
    for (const b of document.querySelectorAll(".preset")) b.setAttribute("aria-pressed", b.dataset.preset === shape);
    $("rows").value = game.rows;
    $("cols").value = game.cols;
    const cells = game.rows * game.cols;
    const [, max] = filledRange(game);
    $("filled").replaceChildren(
      ...range(filledRange(game)).map((n) => h("option", { value: n }, n === cells ? `${n} (carton plein)` : `${n} (${plural(cells - n, "case")} vide${cells - n > 1 ? "s" : ""})`))
    );
    $("filled").value = game.filled;
    $("filledHint").textContent = max < cells ? `Le thème ${THEMES[game.theme].name} a ${THEMES[game.theme].pictures.length} dessins : ${max} au plus par carton.` : "";
    $("count").value = game.count;
    $("style").value = game.style;
    renderPhotoInfo();
    $("labels").checked = game.labels;
    $("blackWhite").checked = game.blackWhite;
    if (document.activeElement !== $("code")) $("code").value = game.code;
    $("rule").replaceChildren(...rulesFor(game).map((r) => h("option", { value: r }, RULES[r])));
    $("rule").value = game.rule;
    $("tabletPick").value = game.pick;
    $("pickHint").textContent =
      game.pick === "hasard"
        ? `Chaque tablette reçoit un carton de 1 à ${game.count} et le garde. Deux tablettes peuvent tomber sur le même carton.`
        : "L'élève tape son numéro ou touche « Au hasard ».";
    $("winHint").checked = game.winHint;
    $("perPage").value = prefs.perPage;
    $("openTeacher").href = viewUrl("enseignant", game);
    $("openBoard").href = viewUrl("tbi", game);
    replaceHash(game);
    saveGame(game);

    pages = layoutPrintPages(game, buildCards(game), prefs.perPage);
    lazy.disconnect();
    $("preview").replaceChildren(...pages.map((_, i) => placeholder(i)));
  }

  // ---------- Photos : couverture du thème et crédits (licences CC BY / CC BY-SA) ----------
  // Lien externe seulement vers une adresse https (données générées, mais jamais de « javascript: »).
  const link = (url, label) => (/^https:\/\//.test(url ?? "") ? h("a", { href: url, target: "_blank", rel: "noopener" }, label) : label);
  function renderPhotoInfo() {
    const pictures = THEMES[game.theme].pictures;
    const credits = pictures.map(([picture, word]) => [word, PHOTOS[pictureFile(picture)]]).filter(([, c]) => c);
    const missing = pictures.length - credits.length;
    $("styleHint").textContent =
      game.style !== "photo" ? "" : missing === 0 ? "Photos libres de Wikimedia Commons." : `${plural(missing, "dessin")} sans photo : l'emoji le remplace.`;
    $("photoCredits").hidden = game.style !== "photo" || credits.length === 0;
    $("photoCreditsList").replaceChildren(
      ...credits.map(([word, c]) =>
        h(
          "li",
          {},
          link(c.source, word),
          ` : ${c.author}, `,
          link(c.licenseUrl, c.license)
        )
      )
    );
  }

  // ---------- Impression et partage ----------
  const status = (text) => ($("status").textContent = text);
  async function download(svgs, name, button) {
    button.disabled = true;
    status("Préparation du PDF…");
    try {
      const blob = await buildPdf(svgs);
      const url = URL.createObjectURL(blob);
      const a = h("a", { href: url, download: name });
      document.body.append(a);
      a.click();
      a.remove();
      setTimeout(() => URL.revokeObjectURL(url), 60_000);
      status(`PDF prêt : ${name}`);
    } catch (e) {
      status(`Le PDF n'a pas pu être créé (${e.message}).`);
    } finally {
      button.disabled = false;
    }
  }
  const fileBase = () => `loto-${game.theme}-${game.code}`;
  $("pdfCards").onclick = (e) =>
    download(
      layoutPrintPages(game, buildCards(game), prefs.perPage).map((p) => renderPrintPage(p, game, prefs.perPage)),
      `${fileBase()}-cartons.pdf`,
      e.currentTarget
    );
  $("pdfPictures").onclick = (e) => download([renderPictureSheet(layoutPictureSheet(game), game)], `${fileBase()}-dessins.pdf`, e.currentTarget);
  $("tabletQr").onclick = () => showQr(viewUrl("tablette", game), `Loto ${THEMES[game.theme].name} : scanne avec la tablette`);
  $("copyLink").onclick = async () => status((await copyText(viewUrl(null, game))) ? "Lien de la partie copié." : "Copie impossible : utilise la barre d'adresse.");

  render();
}
