// Adresses des modes : ?vue=<mode> pour le mode, #<partie> pour les réglages (voir share.js).
import { encodeGame } from "./share.js";

export function viewUrl(view, game, extra = {}) {
  const url = new URL(window.location.href);
  url.search = view ? `?vue=${view}` : "";
  url.hash = encodeGame(game, extra);
  return url.href;
}

// Met à jour le fragment de la page sans recharger ni créer d'entrée d'historique.
export function replaceHash(game, extra = {}) {
  history.replaceState(null, "", "#" + encodeGame(game, extra));
}
