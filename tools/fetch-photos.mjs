// Fabrique les photos du loto à partir des choix faits à l'œil dans tools/photos-choices.json.
//
// Usage : node tools/fetch-photos.mjs [--force] [clé…]
//   - sans clé : traite toutes les photos choisies ; avec des clés (pictureFile(emoji), ex. 1f384) : seulement celles-là ;
//   - --force : retélécharge les originaux même s'ils sont déjà dans le dossier temporaire.
//
// Pour chaque choix { file: "File:… sur Commons", gravity?: "north"…, crop?: { x, y, size }, fit?: "blur" | "#ffffff",
// note?: mot } :
//   1. lit sur l'API de Wikimedia Commons l'adresse d'une grande vignette (1280 px) et les métadonnées de licence ;
//   2. refuse tout ce qui n'est pas CC0, domaine public, CC BY ou CC BY-SA ;
//   3. télécharge l'image dans /tmp/loto-photos/src/ (jamais dans le dépôt : ce sont des données non vérifiées) ;
//   4. avec ImageMagick (`magick`), recadre en carré 400 × 400 : centré (ou selon gravity), ou bien sur le carré
//      crop = centre (x, y en fraction de la largeur / hauteur) et côté (size en fraction du petit côté) ;
//      ou, avec fit, garde l'image entière centrée sur un fond flou ("blur") ou uni (couleur) pour un sujet très large ;
//      JPEG progressif qualité 72, sRGB, sans métadonnées → photos/couleur/<clé>.jpg, et en niveaux de gris → photos/nb/<clé>.jpg ;
//   5. régénère src/data/photos.js (titre, auteur, licence, lien de la licence, page source) pour les crédits.
// Les photos qui ne sont plus dans les choix sont supprimées. Au plus 2 requêtes par seconde vers Wikimedia.
import { mkdirSync, writeFileSync, existsSync, readFileSync, readdirSync, rmSync } from "node:fs";
import { execFileSync } from "node:child_process";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

const ROOT = join(dirname(fileURLToPath(import.meta.url)), "..");
const UA = "loto-image-builder/1.0 (educational open-source project)";
const API = "https://commons.wikimedia.org/w/api.php";
const TMP = "/tmp/loto-photos/src";
const SIZE = 400;
const QUALITY = 72;
const SRGB = "/System/Library/ColorSync/Profiles/sRGB Profile.icc";

const ALLOWED = (lic) => /^(cc0|pd|cc-by-\d|cc-by-sa-\d)/i.test(lic ?? "") && !/-(nc|nd)\b/i.test(lic);

const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
// Au plus 2 requêtes par seconde en tout, et une requête à l'API toutes les 1,5 s (sinon erreurs 429).
let last = 0;
let lastApi = 0;
async function get(url) {
  const api = url.startsWith(API);
  const wait = Math.max(last + 500, api ? lastApi + 1500 : 0) - Date.now();
  if (wait > 0) await sleep(wait);
  last = Date.now();
  if (api) lastApi = last;
  for (let attempt = 0; ; attempt++) {
    const res = await fetch(url, { headers: { "User-Agent": UA } });
    if (res.ok) return res;
    if (attempt >= 6 || (res.status !== 429 && res.status < 500)) throw new Error(`${res.status} ${url}`);
    const after = Number(res.headers.get("retry-after")) || 30;
    console.warn(`${res.status}, nouvel essai dans ${after * (attempt + 1)} s`);
    await sleep(1000 * after * (attempt + 1));
  }
}

// Texte brut à partir du HTML de l'auteur fourni par Commons.
function plain(html) {
  const entities = { amp: "&", lt: "<", gt: ">", quot: '"', apos: "'", nbsp: " " };
  return (html ?? "")
    .replace(/<[^>]*>/g, " ")
    .replace(/&(#x[0-9a-f]+|#\d+|\w+);/gi, (m, e) =>
      e[0] === "#" ? String.fromCodePoint(e[1] === "x" || e[1] === "X" ? parseInt(e.slice(2), 16) : +e.slice(1)) : entities[e.toLowerCase()] ?? m)
    .replace(/\s+/g, " ")
    .trim();
}

function licenseUrl(meta) {
  const url = meta.LicenseUrl?.value;
  if (url) return url.replace(/^http:/, "https:").replace(/([^/])$/, "$1/");
  const lic = meta.License?.value ?? "";
  if (/^cc0/i.test(lic)) return "https://creativecommons.org/publicdomain/zero/1.0/";
  if (/^pd/i.test(lic)) return "https://creativecommons.org/publicdomain/mark/1.0/";
  throw new Error(`lien de licence introuvable (${lic})`);
}

async function imageInfo(titles) {
  const info = {};
  for (let i = 0; i < titles.length; i += 50) {
    const p = new URLSearchParams({
      action: "query", format: "json", formatversion: "2", titles: titles.slice(i, i + 50).join("|"), redirects: "1",
      prop: "imageinfo", iiprop: "url|extmetadata|size|mime", iiurlwidth: "1280",
    });
    const data = await (await get(`${API}?${p}`)).json();
    const alias = {};
    for (const n of [...(data.query?.normalized ?? []), ...(data.query?.redirects ?? [])]) alias[n.to] = n.from;
    for (const pg of data.query?.pages ?? []) {
      let t = pg.title;
      while (alias[t]) t = alias[t];
      info[t] = pg;
    }
  }
  return info;
}

function magick(args) {
  return execFileSync("magick", args, { encoding: "utf8" });
}

function process400(src, choice, tmpPng) {
  const [w, h] = magick([src + "[0]", "-auto-orient", "-format", "%w %h", "info:"]).trim().split(" ").map(Number);
  const geometry = [];
  const profile = existsSync(SRGB) ? ["-profile", SRGB] : ["-colorspace", "sRGB"];
  if (choice.fit) {
    // Sujet trop large pour un carré (véhicule, baleine…) : image entière, sur un fond uni ou flou.
    const fill = `${SIZE}x${SIZE}`;
    const background = choice.fit === "blur"
      ? ["(", "+clone", "-resize", `${fill}^`, "-gravity", "center", "-extent", fill, "-blur", "0x16", "-modulate", "100,80", ")"]
      : ["(", "-size", fill, `xc:${choice.fit}`, ")"];
    magick([src + "[0]", "-auto-orient", ...profile, ...background, "(", "-clone", "0", "-resize", fill, ")",
      "-delete", "0", "-gravity", "center", "-composite", "-strip", tmpPng]);
    return;
  }
  if (choice.crop) {
    const side = Math.round(Math.min(1, choice.crop.size ?? 1) * Math.min(w, h));
    const left = Math.round(Math.max(0, Math.min(w - side, (choice.crop.x ?? 0.5) * w - side / 2)));
    const top = Math.round(Math.max(0, Math.min(h - side, (choice.crop.y ?? 0.5) * h - side / 2)));
    geometry.push("-crop", `${side}x${side}+${left}+${top}`, "+repage", "-resize", `${SIZE}x${SIZE}!`);
  } else {
    geometry.push("-resize", `${SIZE}x${SIZE}^`, "-gravity", choice.gravity ?? "center", "-extent", `${SIZE}x${SIZE}`);
  }
  magick([src + "[0]", "-auto-orient", ...profile, ...geometry, "-strip", tmpPng]);
}

const jpeg = ["-strip", "-interlace", "Plane", "-sampling-factor", "4:2:0", "-quality", String(QUALITY)];

async function main() {
  const args = process.argv.slice(2);
  const force = args.includes("--force");
  const only = args.filter((a) => !a.startsWith("--"));
  const choices = JSON.parse(readFileSync(join(ROOT, "tools/photos-choices.json"), "utf8"));
  const keys = Object.keys(choices).sort();
  const outColor = join(ROOT, "photos/couleur");
  const outGray = join(ROOT, "photos/nb");
  mkdirSync(outColor, { recursive: true });
  mkdirSync(outGray, { recursive: true });
  mkdirSync(TMP, { recursive: true });

  const info = await imageInfo(keys.map((k) => choices[k].file));
  const credits = {};
  for (const k of keys) {
    const c = choices[k];
    const pg = info[c.file];
    const ii = pg?.imageinfo?.[0];
    if (!ii) throw new Error(`${k} : ${c.file} introuvable sur Commons`);
    const meta = ii.extmetadata ?? {};
    const lic = meta.License?.value;
    if (!ALLOWED(lic)) throw new Error(`${k} : licence refusée (${lic}) pour ${c.file}`);
    if (ii.mime !== "image/jpeg") throw new Error(`${k} : ${c.file} n'est pas une photo JPEG`);
    credits[k] = {
      title: pg.title.replace(/^File:/, ""),
      author: plain(meta.Artist?.value).slice(0, 160) || plain(meta.Credit?.value).slice(0, 160) || "Auteur inconnu",
      license: plain(meta.LicenseShortName?.value) || lic,
      licenseUrl: licenseUrl(meta),
      source: ii.descriptionurl,
    };
    if (only.length && !only.includes(k)) continue;
    const src = join(TMP, `${k}.jpg`);
    if (force || !existsSync(src)) writeFileSync(src, Buffer.from(await (await get(ii.thumburl ?? ii.url)).arrayBuffer()));
    const png = join(TMP, `${k}.400.png`);
    process400(src, c, png);
    magick([png, ...jpeg, join(outColor, `${k}.jpg`)]);
    magick([png, "-colorspace", "Gray", ...jpeg, join(outGray, `${k}.jpg`)]);
    rmSync(png);
    console.log(k, c.note ?? "", "→", credits[k].license);
  }

  // Photos retirées des choix.
  for (const dir of [outColor, outGray])
    for (const f of readdirSync(dir)) if (f.endsWith(".jpg") && !choices[f.slice(0, -4)]) rmSync(join(dir, f));

  const lines = keys.map((k) => {
    const v = credits[k];
    const fields = ["title", "author", "license", "licenseUrl", "source"].map((f) => `${f}: ${JSON.stringify(v[f])}`);
    return `  ${JSON.stringify(k)}: { ${fields.join(", ")} },`;
  });
  writeFileSync(
    join(ROOT, "src/data/photos.js"),
    "// Photos (Wikimedia Commons, licences libres) : clé = pictureFile(emoji). Généré par tools/fetch-photos.mjs.\n" +
      `export const PHOTOS = {\n${lines.join("\n")}\n};\n`,
  );
  console.log(`${keys.length} photos, src/data/photos.js régénéré`);
}

await main();
