import { describe, expect, it } from "vitest";
import { PHOTOS } from "../src/data/photos.js";
import { THEMES } from "../src/data/themes.js";
import { hasPhoto, isPhoto, pictureFile, pictureUrl } from "../src/picture.js";

const all = Object.values(THEMES).flatMap((t) => t.pictures.map(([p]) => p));
const withPhoto = all.find(hasPhoto);
const withoutPhoto = all.find((p) => !hasPhoto(p));

describe("adresse des dessins", () => {
  it("emoji par défaut, en couleur ou en noir et blanc", () => {
    expect(pictureUrl("🎄")).toBe("emoji/flat/1f384.svg");
    expect(pictureUrl("🎄", { blackWhite: true })).toBe("emoji/hc/1f384.svg");
    expect(pictureUrl("❄️", { style: "emoji" })).toBe("emoji/flat/2744.svg");
  });

  it.runIf(withPhoto)("photo en style photo, en couleur ou en noir et blanc", () => {
    const file = pictureFile(withPhoto);
    expect(isPhoto(withPhoto, { style: "photo" })).toBe(true);
    expect(pictureUrl(withPhoto, { style: "photo" })).toBe(`photos/couleur/${file}.jpg`);
    expect(pictureUrl(withPhoto, { style: "photo", blackWhite: true })).toBe(`photos/nb/${file}.jpg`);
    expect(isPhoto(withPhoto, { style: "emoji" })).toBe(false);
  });

  it.runIf(withoutPhoto)("sans photo, l'emoji prend le relais", () => {
    expect(isPhoto(withoutPhoto, { style: "photo" })).toBe(false);
    expect(pictureUrl(withoutPhoto, { style: "photo" })).toMatch(/^emoji\/flat\//);
  });

  it("chaque crédit correspond à un dessin d'un thème et cite sa source", () => {
    const files = new Set(all.map(pictureFile));
    for (const [file, c] of Object.entries(PHOTOS)) {
      expect(files.has(file), file).toBe(true);
      expect(c.author && c.license, file).toBeTruthy();
      expect(c.source, file).toMatch(/^https:\/\//);
    }
  });
});
