// Mode enseignant : tirer au sort (ou sortir les dessins à la main, tirage dans un sac), annoncer le dessin,
// ouvrir l'écran TBI synchronisé, et vérifier le carton d'un élève qui crie « Loto ! ».
import { buildCard } from "../cards.js";
import { THEMES } from "../data/themes.js";
import { encodeDrawn } from "../draw.js";
import { createDrawing } from "../drawing.js";
import { replaceHash, viewUrl } from "../links.js";
import { layoutCard, naturalHeight } from "../layout.js";
import { renderCard } from "../render.js";
import { RULES } from "../state.js";
import { loadPrefs, savePrefs } from "../storage.js";
import { $, confirmButton, h, pictureImg, showQr, speak } from "../ui.js";
import { checkCard, describeLine, winningCells, wins } from "../wins.js";

export function startTeacher(game, tirage) {
  const theme = THEMES[game.theme];
  const prefs = loadPrefs();
  $("teacher").hidden = false;
  document.title = `Loto ${theme.name} — enseignant`;
  $("teacherTitle").textContent = `Loto ${theme.name} · code ${game.code}`;
  $("teacherRule").textContent = `On gagne avec ${RULES[game.rule]}`;
  $("teacherBack").href = viewUrl(null, game);
  $("verifyNumber").max = game.count;
  $("teacherVoice").checked = prefs.voice;
  $("teacherVoice").onchange = (e) => {
    prefs.voice = e.target.checked;
    savePrefs(prefs);
  };

  let verified = null; // numéro du carton vérifié, rafraîchi à chaque tirage
  const drawing = createDrawing(game, tirage, (drawn, { local, added }) => {
    render();
    if (local && added !== null && prefs.voice) speak(theme.pictures[added][1]);
  });

  // Dessins du thème, toujours dans le même ordre ; ceux déjà sortis portent leur numéro de sortie.
  const pool = theme.pictures.map(([picture, word], i) =>
    h(
      "button",
      { type: "button", class: "pool-item", dataset: { picture: i }, title: word, onclick: () => drawing.toggle(i) },
      pictureImg(picture, word, game),
      h("span", { class: "pool-word" }, word),
      h("span", { class: "pool-order" })
    )
  );
  $("teacherPool").replaceChildren(...pool);

  function render() {
    const drawn = drawing.drawn;
    replaceHash(game, { tirage: encodeDrawn(drawn) });
    const last = drawn.at(-1);
    $("teacherCurrent").replaceChildren(
      ...(last === undefined
        ? [h("p", { class: "current-empty" }, "Clique sur « Tirer » pour sortir le premier dessin.")]
        : [pictureImg(theme.pictures[last][0], theme.pictures[last][1], game, { class: "current-picture" }), h("p", { class: "current-word" }, theme.pictures[last][1])])
    );
    $("teacherCount").textContent = `${drawn.length} / ${drawing.poolSize} dessins sortis`;
    $("teacherDraw").disabled = drawn.length === drawing.poolSize;
    $("teacherUndo").disabled = drawn.length === 0;
    $("teacherHistory").replaceChildren(...drawn.map((i) => h("li", {}, pictureImg(theme.pictures[i][0], theme.pictures[i][1], game), h("span", {}, theme.pictures[i][1]))));
    pool.forEach((button, i) => {
      const order = drawn.indexOf(i);
      button.setAttribute("aria-pressed", order >= 0);
      button.querySelector(".pool-order").textContent = order >= 0 ? order + 1 : "";
    });
    if (verified) verify(verified);
  }

  // ---------- Vérification d'un carton ----------
  function verify(number) {
    const card = buildCard(game, number);
    const drawnSet = new Set(drawing.drawn);
    const isOn = (i) => drawnSet.has(card.cells[i]);
    const result = checkCard(card, game, isOn);
    const won = wins(game.rule, result);
    const checked = new Set(card.cells.flatMap((p, i) => (p !== null && isOn(i) ? [i] : [])));
    const container = $("verifyCard");
    const w = Math.max(320, Math.min(container.clientWidth || 520, 640));
    const layout = layoutCard(game, card, { w, h: naturalHeight(game, w) });
    container.replaceChildren(renderCard(layout, game, { checked, highlight: won ? winningCells(card, result) : null }));
    const lines = result.full ? "carton plein" : result.lines.map(describeLine).join(", ");
    const missing = result.missing.map((i) => theme.pictures[card.cells[i]][1]);
    const message = won
      ? `✅ Carton n° ${number} gagnant (${lines}) !`
      : `❌ Carton n° ${number} : pas encore ${RULES[game.rule]}.` +
        (lines ? ` Déjà : ${lines}.` : "") +
        (missing.length ? ` Il manque ${missing.length > 6 ? `${missing.length} dessins` : missing.join(", ")}.` : "");
    $("verifyResult").textContent = message;
    $("verifyResult").dataset.won = won;
  }
  $("verifyForm").onsubmit = (e) => {
    e.preventDefault();
    const n = Number($("verifyNumber").value);
    if (!Number.isInteger(n) || n < 1 || n > game.count) {
      verified = null;
      $("verifyCard").replaceChildren();
      $("verifyResult").textContent = `Il y a ${game.count} cartons dans cette partie : choisis un numéro de 1 à ${game.count}.`;
      delete $("verifyResult").dataset.won;
      return;
    }
    verified = n;
    verify(n);
  };

  // ---------- Commandes ----------
  $("teacherDraw").onclick = () => drawing.draw();
  $("teacherUndo").onclick = () => drawing.undo();
  confirmButton($("teacherReset"), () => drawing.reset(), "Tout effacer ?");
  $("teacherBoard").onclick = () => window.open(viewUrl("tbi", game, { tirage: encodeDrawn(drawing.drawn) }), "loto-tbi", "popup,width=1280,height=800");
  $("teacherQr").onclick = () => showQr(viewUrl("tablette", game), `Loto ${theme.name} : scanne avec la tablette`);
  document.addEventListener("keydown", (e) => {
    if (e.target.closest("input, textarea, select, button, a") || !$("qrOverlay").hidden) return;
    if (e.key === " " || e.key === "Enter") {
      e.preventDefault();
      drawing.draw();
    }
  });

  render();
}
