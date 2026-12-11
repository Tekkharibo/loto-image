// Lien de partage : toute la partie dans le fragment de l'URL, en clair et lisible
// (#theme=noel&grille=3x3&dessins=9&cartons=30&code=K3F9&mots=0&nb=0&images=emoji&regle=ligne&victoire=1&tablette=choix).
// Les anciens liens sans « images », « victoire » ni « tablette » prennent les valeurs par défaut.
// Rien n'est envoyé à un serveur ; les clés inconnues sont ignorées, les valeurs invalides remplacées.
// En plus de la partie : « carton » (mode tablette) et « tirage » (dessins déjà tirés, un caractère base 36 chacun).
import { sanitize } from "./state.js";

const int = (v) => (v !== null && v !== undefined && /^\d+$/.test(v) ? Number(v) : undefined);
const bool = (v) => (v === "1" ? true : v === "0" ? false : undefined);

export function encodeGame(game, extra = {}) {
  const params = new URLSearchParams({
    theme: game.theme,
    grille: `${game.rows}x${game.cols}`,
    dessins: game.filled,
    cartons: game.count,
    code: game.code,
    mots: game.labels ? 1 : 0,
    nb: game.blackWhite ? 1 : 0,
    images: game.style,
    regle: game.rule,
    victoire: game.winHint ? 1 : 0,
    tablette: game.pick,
  });
  for (const [k, v] of Object.entries(extra)) if (v !== undefined && v !== null && v !== "") params.set(k, v);
  return params.toString();
}

// Fragment (avec ou sans « # ») → { game, carton, tirage }. `game` est null si le fragment ne décrit pas de partie.
export function decodeHash(hash) {
  const params = new URLSearchParams(String(hash ?? "").replace(/^#/, ""));
  if (!params.has("theme")) return { game: null, carton: undefined, tirage: "" };
  const [rows, cols] = (params.get("grille") ?? "").split("x").map(int);
  const game = sanitize({
    theme: params.get("theme"),
    rows,
    cols,
    filled: int(params.get("dessins")),
    count: int(params.get("cartons")),
    code: (params.get("code") ?? "").toUpperCase(),
    labels: bool(params.get("mots")),
    blackWhite: bool(params.get("nb")),
    style: params.get("images"),
    rule: params.get("regle"),
    winHint: bool(params.get("victoire")),
    pick: params.get("tablette"),
  });
  const carton = int(params.get("carton"));
  return {
    game,
    carton: carton >= 1 && carton <= game.count ? carton : undefined,
    tirage: params.get("tirage") ?? "",
  };
}
