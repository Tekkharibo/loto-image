import { describe, expect, it } from "vitest";
import { decodeDrawn, drawNext, encodeDrawn, toggleDrawn, undoDrawn } from "../src/draw.js";
import { decodeHash, encodeGame } from "../src/share.js";
import { DEFAULTS, filledRange, sanitize } from "../src/state.js";

describe("lien de partage", () => {
  const game = sanitize({ theme: "hiver", rows: 2, cols: 5, filled: 7, count: 25, code: "K3F9", labels: true, blackWhite: false, rule: "colonne" });

  it("aller-retour : la partie est intacte", () => {
    expect(decodeHash("#" + encodeGame(game)).game).toEqual(game);
  });

  it("est lisible", () => {
    expect(encodeGame(game)).toBe("theme=hiver&grille=2x5&dessins=7&cartons=25&code=K3F9&mots=1&nb=0&images=emoji&regle=colonne&victoire=1&tablette=choix");
  });

  it("transporte les réglages des tablettes", () => {
    const g = sanitize({ ...game, winHint: false, pick: "hasard" });
    expect(decodeHash(encodeGame(g)).game).toMatchObject({ winHint: false, pick: "hasard" });
  });

  it("transporte le style des images ; un style inconnu redevient emoji", () => {
    expect(decodeHash(encodeGame(sanitize({ ...game, style: "photo" }))).game.style).toBe("photo");
    expect(decodeHash("#theme=noel&images=video").game.style).toBe("emoji");
    expect(decodeHash("#theme=noel").game.style).toBe("emoji");
  });

  it("un ancien lien sans réglages des tablettes garde les valeurs par défaut", () => {
    const { game: g } = decodeHash("#theme=noel&grille=3x3&dessins=9&cartons=30&code=K3F9&mots=0&nb=0&regle=ligne");
    expect(g).toMatchObject({ winHint: true, pick: "choix" });
    expect(decodeHash("#theme=noel&tablette=n-importe-quoi").game.pick).toBe("choix");
  });

  it("transporte le carton et le tirage", () => {
    const { carton, tirage } = decodeHash(encodeGame(game, { carton: 12, tirage: "a3f" }));
    expect(carton).toBe(12);
    expect(tirage).toBe("a3f");
  });

  it("ignore un numéro de carton hors limites", () => {
    expect(decodeHash(encodeGame(game, { carton: 99 })).carton).toBeUndefined();
  });

  it("répare un lien abîmé avec les valeurs par défaut", () => {
    const { game: g } = decodeHash("#theme=inconnu&grille=zz&dessins=-3&code=%3Cscript%3E&regle=diagonale");
    expect(g.theme).toBe(DEFAULTS.theme);
    expect([g.rows, g.cols]).toEqual([DEFAULTS.rows, DEFAULTS.cols]);
    expect(g.code).toBe(DEFAULTS.code);
    expect(g.filled).toBe(filledRange(g)[1]);
    expect(g.rule).toBe("diagonale");
  });

  it("un fragment sans partie (ancre) n'est pas un lien de partage", () => {
    expect(decodeHash("#reglages").game).toBeNull();
    expect(decodeHash("").game).toBeNull();
  });
});

describe("partie", () => {
  it("borne le nombre de dessins par la grille et par le thème", () => {
    expect(sanitize({ rows: 2, cols: 5, filled: 50 }).filled).toBe(10);
    expect(sanitize({ rows: 6, cols: 9, filled: 54 }).filled).toBe(29); // Noël : 33 dessins − 4
    expect(sanitize({ rows: 3, cols: 3, filled: 1 }).filled).toBe(3); // au moins un par ligne
    expect(sanitize({ rows: 4, cols: 4 }).filled).toBe(16); // carton plein par défaut
  });

  it("refuse la diagonale sur une grille rectangulaire", () => {
    expect(sanitize({ rows: 2, cols: 5, rule: "diagonale" }).rule).toBe("ligne");
    expect(sanitize({ rows: 4, cols: 4, rule: "diagonale" }).rule).toBe("diagonale");
  });
});

describe("tirage", () => {
  it("aller-retour en base 36", () => {
    const drawn = [0, 35, 10, 3];
    expect(encodeDrawn(drawn)).toBe("0za3");
    expect(decodeDrawn("0za3", 36)).toEqual(drawn);
  });

  it("ignore les doublons et les dessins hors thème", () => {
    expect(decodeDrawn("aa!z1", 32)).toEqual([10, 1]);
  });

  it("tire chaque dessin une seule fois", () => {
    let drawn = [];
    for (let i = 0; i < 40; i++) drawn = drawNext(drawn, 32);
    expect(drawn).toHaveLength(32);
    expect(new Set(drawn).size).toBe(32);
  });

  it("tirage à la main et annulation", () => {
    expect(toggleDrawn([1, 2], 3)).toEqual([1, 2, 3]);
    expect(toggleDrawn([1, 2, 3], 2)).toEqual([1, 3]);
    expect(undoDrawn([1, 2, 3])).toEqual([1, 2]);
  });
});
