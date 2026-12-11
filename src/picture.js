// Dessins : Fluent Emoji (Microsoft, MIT) en SVG dans emoji/{flat,hc}/,
// ou photos libres (Wikimedia Commons, crédits dans src/data/photos.js) en JPEG dans photos/{couleur,nb}/.
// Nom de fichier = points de code hexadécimaux séparés par « - », sans le sélecteur de variante FE0F.
import { PHOTOS } from "./data/photos.js";

export function pictureFile(picture) {
  return [...picture]
    .map((c) => c.codePointAt(0))
    .filter((c) => c !== 0xfe0f)
    .map((c) => c.toString(16))
    .join("-");
}

export const hasPhoto = (picture) => Object.hasOwn(PHOTOS, pictureFile(picture));

// Le dessin est-il affiché en photo ? Seulement en style « photo », et si une photo existe :
// sinon l'emoji prend le relais.
export const isPhoto = (picture, { style = "emoji" } = {}) => style === "photo" && hasPhoto(picture);

// Adresse du dessin selon l'apparence de la partie ({ style, blackWhite }).
export function pictureUrl(picture, look = {}) {
  const file = pictureFile(picture);
  if (isPhoto(picture, look)) return `photos/${look.blackWhite ? "nb" : "couleur"}/${file}.jpg`;
  return `emoji/${look.blackWhite ? "hc" : "flat"}/${file}.svg`;
}
