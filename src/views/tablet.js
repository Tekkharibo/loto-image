// Mode tablette : l'élève choisit le numéro de son carton (ou « Au hasard »), ou la tablette lui en attribue un
// au hasard selon la partie ; puis il touche un dessin pour poser (ou enlever) un jeton.
// Les jetons sont libres (l'élève peut se tromper) et mémorisés sur la tablette ; l'enseignant vérifie le carton
// dans son mode. Si la partie l'autorise, l'élève est invité à lever la main quand ses jetons remplissent la règle.
import { buildCard } from "../cards.js";
import { THEMES } from "../data/themes.js";
import { replaceHash } from "../links.js";
import { layoutCard } from "../layout.js";
import { renderCard } from "../render.js";
import { cardsKey, RULES } from "../state.js";
import { loadAssigned, loadMarks, saveAssigned, saveMarks } from "../storage.js";
import { $, confirmButton, h } from "../ui.js";
import { checkCard, winningCells, wins } from "../wins.js";

export function startTablet(game, carton) {
  const theme = THEMES[game.theme];
  const key = cardsKey(game);
  const root = $("tablet");
  root.hidden = false;
  root.style.setProperty("--bg-top", theme.bg[0]);
  root.style.setProperty("--bg-bottom", theme.bg[1]);
  root.style.setProperty("--accent", theme.accent);
  document.body.classList.add("is-tablet");
  document.title = `Loto ${theme.name}`;
  $("pickTitle").textContent = `${theme.emoji} Loto ${theme.name}`;
  $("playRule").textContent = `On gagne avec ${RULES[game.rule]}`;

  let card = null;
  let marks = new Set();

  function showPick() {
    card = null;
    replaceHash(game);
    $("play").hidden = true;
    $("pick").hidden = false;
    $("pickGrid").replaceChildren(
      ...Array.from({ length: game.count }, (_, i) => h("button", { type: "button", class: "pick-number", onclick: () => choose(i + 1) }, i + 1))
    );
  }

  const randomNumber = () => 1 + Math.floor(Math.random() * game.count);

  function choose(number) {
    if (game.pick === "hasard") saveAssigned(key, number);
    card = buildCard(game, number);
    marks = loadMarks(key, number);
    replaceHash(game, { carton: number });
    $("pick").hidden = true;
    $("play").hidden = false;
    render();
  }

  function render() {
    if (!card) return;
    const box = $("playCard").getBoundingClientRect();
    const layout = layoutCard(game, card, { w: Math.max(box.width, 200), h: Math.max(box.height, 200) });
    const result = checkCard(card, game, (i) => marks.has(i));
    // Indication de victoire facultative (réglage de la partie) : sans elle, c'est à l'élève de repérer sa ligne.
    const won = game.winHint && wins(game.rule, result);
    $("playCard").replaceChildren(renderCard(layout, game, { marks, highlight: won ? winningCells(card, result) : null }));
    $("playWin").hidden = !won;
  }

  $("playCard").addEventListener("click", (e) => {
    const cell = e.target.closest("[data-picture]");
    if (!cell || !card) return;
    const i = Number(cell.dataset.cell);
    if (marks.has(i)) marks.delete(i);
    else marks.add(i);
    saveMarks(key, card.number, marks);
    render();
  });
  confirmButton(
    $("playClear"),
    () => {
      marks.clear();
      saveMarks(key, card.number, marks);
      render();
    },
    "Sûr ? Touche encore"
  );
  $("playChange").onclick = showPick;
  $("pickRandom").onclick = () => choose(randomNumber());
  new ResizeObserver(() => render()).observe($("playCard"));

  // Carton attribué au hasard : l'élève ne peut pas en changer ; la tablette garde le même carton pour cette partie.
  if (game.pick === "hasard") {
    $("playChange").hidden = true;
    const assigned = loadAssigned(key);
    choose(carton ?? (assigned >= 1 && assigned <= game.count ? assigned : randomNumber()));
  } else if (carton) choose(carton);
  else showPick();
}
