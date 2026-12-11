// Écran TBI : le dessin qui vient de sortir en très grand, les dessins déjà sortis en bas.
// Seul au tableau, on tire depuis cet écran (bouton, doigt, clavier, télécommande) ; avec la vue enseignant ouverte
// sur l'ordinateur, les deux fenêtres restent synchronisées (voir drawing.js).
import { THEMES } from "../data/themes.js";
import { encodeDrawn } from "../draw.js";
import { createDrawing } from "../drawing.js";
import { replaceHash, viewUrl } from "../links.js";
import { RULES } from "../state.js";
import { loadPrefs, savePrefs } from "../storage.js";
import { $, h, pictureImg, showQr, speak, toggleFullscreen } from "../ui.js";

export function startBoard(game, tirage) {
  const theme = THEMES[game.theme];
  const prefs = loadPrefs();
  const root = $("board");
  root.hidden = false;
  root.style.setProperty("--bg-top", theme.bg[0]);
  root.style.setProperty("--bg-bottom", theme.bg[1]);
  root.style.setProperty("--accent", theme.accent);
  document.body.classList.add("is-board");
  document.title = `Loto ${theme.name} — TBI`;
  $("boardTitle").textContent = `Loto ${theme.name}`;
  $("boardRule").textContent = `On gagne avec ${RULES[game.rule]}`;
  $("boardVoice").checked = prefs.voice;
  $("boardVoice").onchange = (e) => {
    prefs.voice = e.target.checked;
    savePrefs(prefs);
  };

  const drawing = createDrawing(game, tirage, (drawn, { local, added }) => {
    render(true);
    if (local && added !== null && prefs.voice) speak(theme.pictures[added][1]);
  });

  function render(animate = false) {
    const drawn = drawing.drawn;
    replaceHash(game, { tirage: encodeDrawn(drawn) });
    const last = drawn.at(-1);
    const current = $("boardCurrent");
    if (last === undefined) {
      current.replaceChildren(h("p", { class: "board-empty" }, `${theme.emoji} Prêts ? Le loto va commencer !`));
    } else {
      const [picture, word] = theme.pictures[last];
      // Le mot n'apparaît que si la partie l'écrit aussi sur les cartons.
      current.replaceChildren(pictureImg(picture, word, game, { class: "board-picture" }), ...(game.labels ? [h("p", { class: "board-word" }, word)] : []));
      if (animate) {
        current.classList.remove("pop");
        void current.offsetWidth; // relance l'animation
        current.classList.add("pop");
      }
    }
    $("boardCount").textContent = `${drawn.length} / ${drawing.poolSize}`;
    $("boardHistory").replaceChildren(...drawn.slice(0, -1).reverse().map((i) => pictureImg(theme.pictures[i][0], theme.pictures[i][1], game)));
    $("boardDraw").disabled = drawn.length === drawing.poolSize;
    $("boardUndo").disabled = drawn.length === 0;
  }

  $("boardDraw").onclick = () => drawing.draw();
  $("boardUndo").onclick = () => drawing.undo();
  $("boardFull").onclick = () => toggleFullscreen(root);
  $("boardQr").onclick = () => showQr(viewUrl("tablette", game), `Loto ${theme.name} : scanne avec la tablette`);
  // Clavier et télécommande de présentation (flèches, page suivante).
  document.addEventListener("keydown", (e) => {
    if (!$("qrOverlay").hidden || e.target.closest("input")) return;
    if (e.target.closest("button") && (e.key === " " || e.key === "Enter")) return; // le bouton s'en charge
    if ([" ", "Enter", "ArrowRight", "PageDown"].includes(e.key)) {
      e.preventDefault();
      drawing.draw();
    } else if (["Backspace", "ArrowLeft", "PageUp"].includes(e.key)) {
      e.preventDefault();
      drawing.undo();
    } else if (e.key === "f") toggleFullscreen(root);
  });

  render();
}
