// Tirage partagé entre la vue enseignant et l'écran TBI (deux fenêtres du même ordinateur, comme PowerPoint).
// Les fenêtres se parlent par BroadcastChannel : aucun serveur, marche hors connexion.
// Chaque action (tirer, annuler, sortir un dessin à la main, recommencer) part de n'importe quelle fenêtre.
// Chaque état porte une révision (rev) et l'identifiant de sa fenêtre (origin) : une fenêtre n'adopte un état
// que s'il est plus récent, à révision égale celui de la plus grande origine. Deux clics simultanés dans deux
// fenêtres aboutissent ainsi au même tirage partout (l'un des deux clics est perdu, jamais les fenêtres divergent).
// Une fenêtre qui s'ouvre part de la révision -1 : elle adopte l'état des fenêtres déjà ouvertes.
import { THEMES } from "./data/themes.js";
import { decodeDrawn, drawNext, encodeDrawn, toggleDrawn, undoDrawn } from "./draw.js";
import { drawKey } from "./state.js";
import { loadDrawText, saveDrawText } from "./storage.js";

const CHANNEL = "loto-image-tirage";
const newOrigin = () => `${Date.now().toString(36)}-${Math.random().toString(36).slice(2)}`;

// L'état (rev, origin) a est-il plus récent que b ?
export const isNewer = (a, b) => a.rev > b.rev || (a.rev === b.rev && a.origin > b.origin);

// onChange(drawn, { local, added }) : `added` = dessin qui vient de sortir par une action de cette fenêtre.
export function createDrawing(game, initialText, onChange) {
  const key = drawKey(game);
  const poolSize = THEMES[game.theme].pictures.length;
  let drawn = decodeDrawn(initialText || loadDrawText(key), poolSize);
  // Version de l'état courant ; `origin` = fenêtre qui l'a produit.
  let version = { rev: -1, origin: newOrigin() };
  const self = version.origin;
  const channel = typeof BroadcastChannel === "function" ? new BroadcastChannel(CHANNEL) : null;

  const persist = () => saveDrawText(key, encodeDrawn(drawn));
  const publish = () => channel?.postMessage({ type: "state", key, drawn, ...version });
  const apply = (next, added = null) => {
    if (next === drawn) return;
    drawn = next;
    version = { rev: version.rev + 1, origin: self };
    persist();
    publish();
    onChange(drawn, { local: true, added });
  };

  if (channel) {
    channel.onmessage = ({ data }) => {
      if (!data || data.key !== key) return;
      if (data.type === "hello") {
        // Fenêtre déjà ouverte : son état fait autorité face à celle qui arrive (révision -1).
        if (version.rev < 0) version = { rev: 0, origin: self };
        publish();
      }
      else if (data.type === "state" && Array.isArray(data.drawn) && Number.isInteger(data.rev) && typeof data.origin === "string") {
        const incoming = { rev: data.rev, origin: data.origin };
        if (!isNewer(incoming, version)) return;
        version = incoming;
        const valid = data.drawn.filter((i) => Number.isInteger(i) && i >= 0 && i < poolSize);
        const next = decodeDrawn(encodeDrawn(valid), poolSize);
        if (encodeDrawn(next) === encodeDrawn(drawn)) return;
        drawn = next;
        persist();
        onChange(drawn, { local: false, added: null });
      }
    };
    channel.postMessage({ type: "hello", key });
  }
  persist();

  return {
    poolSize,
    get drawn() {
      return drawn;
    },
    draw() {
      const next = drawNext(drawn, poolSize);
      apply(next, next.length > drawn.length ? next.at(-1) : null);
    },
    undo: () => apply(undoDrawn(drawn)),
    toggle(i) {
      const next = toggleDrawn(drawn, i);
      apply(next, next.length > drawn.length ? i : null);
    },
    reset: () => apply([]),
    close: () => channel?.close(),
  };
}
