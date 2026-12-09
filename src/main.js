// Point d'entrée : ?vue=<mode> choisit le mode, le fragment #… porte la partie (voir share.js).
// Sans partie dans le lien : la dernière partie mémorisée, sinon une nouvelle avec un code au hasard.
import { randomCode } from "./random.js";
import { decodeHash } from "./share.js";
import { sanitize } from "./state.js";
import { loadGame } from "./storage.js";
import { startBoard } from "./views/board.js";
import { startSetup } from "./views/setup.js";
import { startTablet } from "./views/tablet.js";
import { startTeacher } from "./views/teacher.js";

const view = new URLSearchParams(window.location.search).get("vue");
const { game: fromLink, carton, tirage } = decodeHash(window.location.hash);
const game = fromLink ?? loadGame() ?? sanitize({ code: randomCode() });

if (view === "tablette") startTablet(game, carton);
else if (view === "enseignant") startTeacher(game, tirage);
else if (view === "tbi") startBoard(game, tirage);
else startSetup(game);

// Lien modifié à la main dans la barre d'adresse : on repart de ce lien.
window.addEventListener("hashchange", () => window.location.reload());
