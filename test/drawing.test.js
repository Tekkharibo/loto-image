// Synchronisation du tirage entre deux fenêtres (vue enseignant + écran TBI), simulées par deux instances
// dans le même processus : Node fournit BroadcastChannel.
import { afterEach, describe, expect, it } from "vitest";
import { createDrawing } from "../src/drawing.js";
import { sanitize } from "../src/state.js";

const game = sanitize({ theme: "noel", code: "SYNC" });
const settle = () => new Promise((r) => setTimeout(r, 50));
const open = [];
const window_ = (initial = "") => {
  const d = createDrawing(game, initial, () => {});
  open.push(d);
  return d;
};
afterEach(() => open.splice(0).forEach((d) => d.close()));

describe("tirage partagé", () => {
  it("une action dans une fenêtre arrive dans l'autre", async () => {
    const teacher = window_();
    const board = window_();
    await settle();
    teacher.toggle(4);
    await settle();
    expect(board.drawn).toEqual([4]);
    board.undo();
    await settle();
    expect(teacher.drawn).toEqual([]);
  });

  it("une fenêtre qui s'ouvre reprend le tirage en cours", async () => {
    window_("012");
    await settle();
    const board = window_();
    await settle();
    expect(board.drawn).toEqual([0, 1, 2]);
  });

  it("une fenêtre rechargée reprend l'état de celle restée ouverte, pas son ancien lien", async () => {
    const board = window_();
    await settle();
    board.toggle(5);
    await settle();
    const teacher = window_("01"); // ancien lien avec un tirage périmé
    await settle();
    expect(teacher.drawn).toEqual([5]);
    expect(board.drawn).toEqual([5]);
  });

  it("deux tirages simultanés : les deux fenêtres finissent sur le même tirage", async () => {
    const teacher = window_();
    const board = window_();
    await settle();
    // Les deux cliquent avant d'avoir reçu le message de l'autre.
    teacher.toggle(1);
    board.toggle(2);
    await settle();
    expect(teacher.drawn).toEqual(board.drawn);
    // Et la suite reste synchronisée.
    teacher.toggle(3);
    await settle();
    expect(board.drawn).toEqual(teacher.drawn);
  });
});
