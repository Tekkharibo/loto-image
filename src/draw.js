// Tirage : liste ordonnée des dessins sortis (indices dans le thème). Il s'écrit dans le lien
// avec un caractère base 36 par dessin (« tirage=a3f0… »), d'où 36 dessins au plus par thème.

export const encodeDrawn = (drawn) => drawn.map((i) => i.toString(36)).join("");

// Indices valides et sans doublon seulement (lien abîmé ou thème changé).
export function decodeDrawn(text, poolSize) {
  const drawn = [];
  for (const ch of String(text ?? "").toLowerCase()) {
    const i = parseInt(ch, 36);
    if (Number.isInteger(i) && i < poolSize && !drawn.includes(i)) drawn.push(i);
  }
  return drawn;
}

// Tire au sort un dessin pas encore sorti ; tirage inchangé quand tout est sorti.
export function drawNext(drawn, poolSize, rand = Math.random) {
  const left = [];
  for (let i = 0; i < poolSize; i++) if (!drawn.includes(i)) left.push(i);
  if (!left.length) return drawn;
  return [...drawn, left[Math.floor(rand() * left.length)]];
}

// Tirage à la main (sac de papiers) : le dessin cliqué entre dans le tirage, ou en sort s'il y était.
export const toggleDrawn = (drawn, i) => (drawn.includes(i) ? drawn.filter((d) => d !== i) : [...drawn, i]);

export const undoDrawn = (drawn) => drawn.slice(0, -1);
