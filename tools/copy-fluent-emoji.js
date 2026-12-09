#!/usr/bin/env node
// Copie dans emoji/ les dessins Fluent Emoji (Microsoft, licence MIT) utilisés par src/data/themes.js.
// Usage : node tools/copy-fluent-emoji.js /chemin/vers/fluentui-emoji [--list-dirs]
//   (clone de https://github.com/microsoft/fluentui-emoji ; seuls les SVG sont nécessaires)
//   --list-dirs : affiche seulement les dossiers nécessaires (pour un clone « sparse »), sans rien copier.
import fs from "node:fs";
import path from "node:path";
import { THEMES } from "../src/data/themes.js";
import { pictureFile } from "../src/picture.js";

const repo = process.argv[2];
if (!repo) {
  console.error("Usage : node tools/copy-fluent-emoji.js /chemin/vers/fluentui-emoji [--list-dirs]");
  process.exit(1);
}
const root = path.join(import.meta.dirname, "..");
const assets = path.join(repo, "assets");

const index = {};
for (const dir of fs.readdirSync(assets)) {
  const meta = path.join(assets, dir, "metadata.json");
  if (fs.existsSync(meta)) index[pictureFile(JSON.parse(fs.readFileSync(meta, "utf8")).glyph)] = dir;
}

const used = new Set(Object.values(THEMES).flatMap((t) => t.pictures.map(([p]) => p)));
const missing = [...used].filter((p) => !index[pictureFile(p)]);
if (missing.length) {
  console.error("Introuvables dans Fluent Emoji :", missing.join(" "));
  process.exit(1);
}
if (process.argv.includes("--list-dirs")) {
  for (const p of used) console.log(`/assets/${index[pictureFile(p)]}/`);
  process.exit(0);
}

const styles = { flat: "Flat", hc: "High Contrast" };
for (const p of used) {
  const dir = path.join(assets, index[pictureFile(p)]);
  // Emojis avec teintes de peau : variante « Default ».
  const base = fs.existsSync(path.join(dir, "Default")) ? path.join(dir, "Default") : dir;
  for (const [out, style] of Object.entries(styles)) {
    const src = path.join(base, style);
    const svg = fs.readdirSync(src).find((f) => f.endsWith(".svg"));
    fs.mkdirSync(path.join(root, "emoji", out), { recursive: true });
    fs.copyFileSync(path.join(src, svg), path.join(root, "emoji", out, pictureFile(p) + ".svg"));
  }
}
fs.copyFileSync(path.join(repo, "LICENSE"), path.join(root, "emoji", "LICENSE.txt"));
console.log(`${used.size} emojis copiés.`);
