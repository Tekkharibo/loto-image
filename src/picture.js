// Dessins : Fluent Emoji (Microsoft, MIT) en SVG dans emoji/{flat,hc}/.
// Nom de fichier = points de code hexadécimaux séparés par « - », sans le sélecteur de variante FE0F.
export function pictureFile(picture) {
  return [...picture]
    .map((c) => c.codePointAt(0))
    .filter((c) => c !== 0xfe0f)
    .map((c) => c.toString(16))
    .join("-");
}

// Adresse du dessin, en couleur ou en noir et blanc (High Contrast).
export const pictureUrl = (picture, blackWhite = false) => `emoji/${blackWhite ? "hc" : "flat"}/${pictureFile(picture)}.svg`;
