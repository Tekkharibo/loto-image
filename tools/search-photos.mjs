// Recherche de photos candidates sur Wikimedia Commons, pour choisir à l'œil celles du loto.
// Usage : node tools/search-photos.mjs [clé…]   (sans clé : tous les dessins des thèmes)
// Pour chaque dessin (clé = pictureFile(emoji)), interroge Commons avec les requêtes anglaises de QUERIES ci-dessous,
// ne garde que les photos JPEG sous licence libre acceptée (CC0, domaine public, CC BY, CC BY-SA), télécharge des
// vignettes de 250 px dans /tmp/loto-photos/cand/<clé>/ et fabrique des planches contact (montage d'ImageMagick)
// dans /tmp/loto-photos/sheets/ à regarder pour remplir tools/photos-choices.json.
// Les fichiers téléchargés ne sont jamais placés dans le dépôt. Au plus 2 requêtes par seconde.
import { mkdirSync, writeFileSync, existsSync, readFileSync, rmSync } from "node:fs";
import { pathToFileURL } from "node:url";
import { THEMES } from "../src/data/themes.js";
import { pictureFile } from "../src/picture.js";

export const UA = "loto-image-builder/1.0 (educational open-source project)";
export const API = "https://commons.wikimedia.org/w/api.php";
const WORK = "/tmp/loto-photos";
const PER_CONCEPT = 8;

// clé → requêtes en anglais ; null = pas de photo (personne réelle, concept abstrait ou arme) : l'emoji reste.
const QUERIES = {
  "1f342": ["autumn leaf", "fallen leaf orange"], "1f341": ["maple leaf red", "red maple leaf autumn"],
  "1f344": ["Amanita muscaria mushroom", "mushroom boletus"], "1f330": ["sweet chestnut", "chestnuts"],
  "1f994": ["hedgehog Erinaceus europaeus", "hedgehog"], "1f34e": ["red apple", "apple fruit"],
  "1f43f": ["red squirrel", "squirrel"], "2614": ["umbrella open", "umbrella rain"],
  "1f347": ["grapes bunch", "table grapes"], "1f967": ["apple pie", "fruit tart"],
  "1f33d": ["corn cob", "maize ear"], "1f989": ["long-eared owl", "eagle owl"],
  "1f9fa": ["wicker basket", "basket"], "1f350": ["pear fruit", "pear"],
  "1f383": ["pumpkin", "pumpkin orange"], "1f462": ["rubber boot", "rain boots"],
  "1f327": ["rain drops puddle", "rain falling"], "1f32c": ["windsock", "wind blowing trees"],
  "1f32b": ["fog landscape", "foggy trees"], "1f98a": ["red fox", "Vulpes vulpes"],
  "1fab5": ["firewood log", "wood logs"], "1f954": ["potato tuber", "potatoes"],
  "1f955": ["carrot", "carrots"], "1f40c": ["Helix pomatia snail", "garden snail"],
  "1f333": ["oak tree solitary", "tree in field"], "1f9e5": ["coat", "winter coat jacket"],
  "1f9e3": ["scarf knitted", "wool scarf"], "1f392": ["school bag", "backpack"],
  "1f36f": ["honey jar", "honey"], "1f98c": ["red deer stag", "reindeer"],
  "1fa81": ["kite flying sky", "kite"], "1f43b": ["brown bear", "Ursus arctos"],
  "26c4": ["snowman", "snowman carrot nose"], "2744": ["snowflake macro", "snow crystal"],
  "1f9e4": ["gloves wool", "mittens"], "1f3bf": ["skis", "alpine skis"],
  "26f8": ["ice skate", "figure skates"], "1f3d4": ["snowy mountain peak", "Matterhorn"],
  "2615": ["hot chocolate mug", "hot chocolate whipped cream"], "1f9ca": ["ice cubes", "ice cube"],
  "1f427": ["penguin", "king penguin"], "1f6f7": ["wooden sled", "sledge snow"],
  "1f9e6": ["socks", "wool socks"], "1f9ad": ["harbor seal", "seal pup"],
  "1f328": ["snowfall", "snow falling"], "1f43b-200d-2744": ["polar bear", "Ursus maritimus"],
  "1f3d2": ["hockey stick puck", "ice hockey stick"], "1f525": ["campfire", "fire flames"],
  "1f56f": ["candle flame", "candle"], "1f43a": ["grey wolf", "Canis lupus"],
  "1f332": ["fir tree", "spruce tree snow"], "1f3c2": ["snowboard", "snowboard board"],
  "1f976": null, "1f34a": ["orange fruit", "clementine"], "1f372": ["soup bowl", "vegetable soup"],
  "1f430": ["rabbit", "domestic rabbit"], "1f9f6": ["ball of yarn", "yarn wool balls"],
  "1fad6": ["teapot", "teapot porcelain"], "1f6d6": ["wooden hut", "log cabin"],
  "1f338": ["cherry blossom", "cherry blossoms branch"], "1f337": ["tulip", "red tulip"],
  "1f41d": ["honey bee", "Apis mellifera flower"], "1f98b": ["butterfly", "peacock butterfly"],
  "1f331": ["seedling", "sprout plant"], "1f308": ["rainbow", "rainbow sky"],
  "1f41e": ["ladybird", "Coccinella septempunctata"], "1f33c": ["daisy flower", "Leucanthemum vulgare"],
  "1f426": ["robin bird", "bird blue tit"], "1f353": ["strawberry", "strawberries"],
  "1faba": ["bird nest eggs", "nest with eggs"], "1f41b": ["caterpillar", "caterpillar green"],
  "1f438": ["frog", "green frog"], "1f423": ["chick", "baby chick"],
  "1f411": ["sheep", "lamb"], "1f33b": ["sunflower", "Helianthus annuus flower"],
  "1f339": ["red rose", "rose flower"], "1f352": ["cherries", "cherry fruit"],
  "1f31e": ["sun blue sky", "sun"], "1f41c": ["ant", "red ant"],
  "1fab1": ["earthworm", "Lumbricus terrestris"], "1f986": ["mallard duck", "duck"],
  "1f6b2": ["bicycle", "bicycle side view"], "1f404": ["cow", "dairy cow"],
  "1fab4": ["potted plant", "houseplant pot"],
  "2600": ["sun blue sky", "sun summer sky"], "1f3d6": ["beach", "sandy beach"],
  "1f349": ["watermelon slice", "watermelon"], "1f366": ["ice cream cone", "ice cream"],
  "1f334": ["palm tree", "coconut palm"], "1f41a": ["seashell", "sea shell"],
  "1fa74": ["flip-flops", "flip flop sandals"], "1f576": ["sunglasses", "sunglasses isolated"],
  "1f3c4": ["surfboard", "surfing wave"], "1f980": ["crab", "shore crab"],
  "1f9c3": ["orange juice glass", "juice box"], "26f1": ["beach umbrella", "parasol beach"],
  "1f420": ["tropical fish", "clownfish"], "1f42c": ["dolphin", "bottlenose dolphin"],
  "26f5": ["sailboat", "sailing boat"], "1fa71": ["swimsuit", "swimming costume"],
  "1f452": ["straw hat", "sun hat"], "1f30a": ["ocean wave", "wave sea"],
  "1f351": ["peach fruit", "peaches"], "26fa": ["tent camping", "dome tent"],
  "1f3a3": ["fishing rod", "fishing pole"], "1f419": ["octopus", "Octopus vulgaris"],
  "1f9f4": ["sunscreen bottle", "sun cream"], "1f34b": ["lemon", "lemons"],
  "1faa3": ["sand bucket beach", "bucket"], "1f34d": ["pineapple", "pineapple fruit"],
  "1f99f": ["mosquito", "Culex mosquito"], "2708": ["airplane", "airliner"],
  "1f965": ["coconut", "coconut halves"], "1f3d0": ["beach ball", "volleyball ball"],
  "1f47b": ["halloween ghost decoration", "ghost costume"], "1f987": ["bat flying", "fruit bat"],
  "1f577": ["garden spider", "Araneus diadematus"], "1f578": ["spider web dew", "spider web"],
  "1f9d9": ["witch hat", "wizard hat"], "1f480": ["halloween skull decoration", "sugar skull"],
  "1f36c": ["candy sweets", "wrapped candy"], "1f319": ["crescent moon", "moon"],
  "1f408-200d-2b1b": ["black cat", "black cat sitting"], "1f9db": null,
  "1f36d": ["lollipop", "swirl lollipop"], "1f52e": ["crystal ball", "glass sphere"],
  "1f9f9": ["broom", "besom broom"], "1f9df": null,
  "1f36b": ["chocolate bar", "chocolate"], "1faa6": ["halloween tombstone decoration", "gravestone"],
  "1f3da": ["haunted house", "abandoned house"], "26b0": ["halloween coffin decoration", "coffin"],
  "1f9b4": ["dog bone chew", "dog bone toy"], "1f479": ["monster plush", "monster costume"],
  "1f400": ["brown rat", "fancy rat"], "1f5dd": ["old key", "antique key"],
  "1f9ea": ["potion bottle", "colorful liquid flask"], "1f3ad": ["venetian mask", "carnival mask"],
  "1fa84": ["magic wand", "magic wand toy"], "1f9de": ["aladdin lamp", "oil lamp genie"],
  "1f9cc": ["troll figurine", "troll statue Norway"],
  "1f384": ["christmas tree", "decorated christmas tree"], "1f385": ["santa claus figurine", "santa claus ornament"],
  "1f936": null, "1f381": ["gift box ribbon", "christmas present"],
  "2b50": ["christmas star ornament", "star tree topper"], "1f514": ["bell", "brass bell"],
  "1f36a": ["cookie", "christmas cookies"], "2603": ["snowman", "snowman scarf"],
  "1f380": ["ribbon bow", "red bow ribbon"], "1f95b": ["glass of milk", "milk glass"],
  "1f9f8": ["teddy bear", "teddy bear plush"], "1f682": ["steam locomotive", "steam train"],
  "1f3b6": null, "2709": ["envelope letter", "envelope"], "1f3e0": ["house", "detached house"],
  "1f9dd": ["christmas elf figurine", "nisse figurine"], "1f941": ["drum", "snare drum"],
  "1f3ba": ["trumpet", "trumpet instrument"], "1fa86": ["matryoshka doll", "matryoshka"],
  "1f921": ["clown figurine", "clown nose"], "1f389": ["party popper", "party horn blower"],
  "1f38a": ["confetti", "colorful confetti"], "1f95e": ["crepes", "pancakes stack"],
  "1f9b8": null, "1f9da": ["fairy figurine", "fairy statue"], "1f916": ["toy robot", "robot toy tin"],
  "1f478": null, "1f934": null, "1f984": ["unicorn plush", "unicorn toy"],
  "1f3f4-200d-2620": ["jolly roger flag", "pirate flag"], "1f451": ["crown", "royal crown"],
  "1f388": ["balloon", "red balloon"], "1fa85": ["piñata", "pinata"],
  "1f981": ["lion", "male lion"], "1f996": ["dinosaur model", "tyrannosaurus statue"],
  "1f977": null, "1f9d1-200d-1f692": ["firefighter helmet", "firefighter"],
  "1f9dc": ["mermaid figurine", "mermaid statue"], "1f3aa": ["circus tent", "big top circus"],
  "1f369": ["donut", "doughnut"], "1f47d": ["alien toy", "alien figurine"],
  "1f9d1-200d-1f680": ["astronaut spacewalk", "space suit"], "1f409": ["dragon statue", "dragon sculpture"],
  "1f3a9": ["top hat", "top hat black"],
  "1f95a": ["egg", "hen egg"], "1f414": ["hen", "chicken hen"], "1f413": ["rooster", "cockerel"],
  "1f407": ["hare", "Lepus europaeus"], "1f9c1": ["cupcake", "cupcakes"],
  "1f41f": ["fish", "goldfish"], "1f3a8": ["paint palette", "artist palette"],
  "1f436": ["dog", "puppy"], "1f431": ["cat", "kitten"], "1f42d": ["house mouse", "mouse"],
  "1f43c": ["giant panda", "panda"], "1f428": ["koala", "Phascolarctos cinereus"],
  "1f42f": ["tiger", "Bengal tiger"], "1f42e": ["cow", "cow head"], "1f437": ["pig", "domestic pig"],
  "1f435": ["monkey", "macaque"], "1f434": ["horse", "horse standing"],
  "1f422": ["tortoise", "turtle"], "1f40d": ["snake", "grass snake"],
  "1f418": ["elephant", "African elephant"], "1f992": ["giraffe", "Giraffa"],
  "1f993": ["zebra", "plains zebra"], "1f99b": ["hippopotamus", "hippo"],
  "1f40a": ["crocodile", "Nile crocodile"], "1f410": ["goat", "domestic goat"],
  "1f42a": ["camel", "dromedary"], "1f998": ["kangaroo", "red kangaroo"],
  "1f34c": ["banana", "bananas"], "1fad0": ["blueberries", "blueberry"],
  "1f348": ["melon", "cantaloupe"], "1f96d": ["mango", "mango fruit"], "1f95d": ["kiwifruit", "kiwi fruit"],
  "1f345": ["tomato", "tomatoes"], "1f346": ["eggplant", "aubergine"], "1f951": ["avocado", "avocado halves"],
  "1fadb": ["pea pod", "green peas"], "1f966": ["broccoli", "broccoli head"],
  "1f96c": ["lettuce", "lettuce head"], "1f952": ["cucumber", "cucumbers"],
  "1f336": ["chili pepper", "red chili"], "1fad1": ["bell pepper", "red bell pepper"],
  "1f9c4": ["garlic", "garlic bulb"], "1f9c5": ["onion", "onions"], "1f95c": ["peanuts", "peanut"],
  "1f360": ["sweet potato", "sweet potatoes"],
  "1f433": ["humpback whale", "whale"], "2693": ["anchor", "ship anchor"],
  "1f988": ["shark", "great white shark"], "1f991": ["squid", "Loligo"], "1fab8": ["coral reef", "coral"],
  "1f99e": ["lobster", "European lobster"], "1f421": ["pufferfish", "porcupinefish inflated"],
  "1f990": ["shrimp", "prawn"], "1fabc": ["jellyfish", "moon jellyfish"],
  "1f3dd": ["tropical island", "small island"], "1f6a2": ["cruise ship", "ocean liner"],
  "1f5fa": ["paper map", "folded map"], "1f531": null, "1f93f": ["diving mask", "snorkel mask"],
  "1f9a6": ["otter", "sea otter"], "1f6df": ["lifebuoy", "life ring"],
  "1f9a9": ["flamingo", "greater flamingo"],
  "1f697": ["car", "small car"], "1f695": ["taxi", "taxi cab"], "1f68c": ["bus", "city bus"],
  "1f691": ["ambulance", "ambulance France"], "1f692": ["fire engine", "fire truck"],
  "1f693": ["police car", "police car France"], "1f69a": ["truck", "lorry"],
  "1f69c": ["tractor", "farm tractor"], "1f3cd": ["motorcycle", "motorbike"],
  "1f6f5": ["scooter", "motor scooter"], "1f6f4": ["kick scooter", "kick scooter child"],
  "1f686": ["high-speed train", "train"], "1f687": ["metro train", "subway train"],
  "1f68a": ["tram", "tramway"], "1f681": ["helicopter", "helicopter flying"],
  "1f680": ["rocket launch", "rocket"], "1f6f8": ["flying saucer", "UFO model"],
  "1f6f6": ["canoe", "canoe kayak"], "1f6a1": ["cable car", "aerial tramway"],
  "1f6f9": ["skateboard", "skateboard deck"], "1f6fc": ["roller skates", "quad roller skates"],
  "1fa82": ["parachute", "parachute sky"], "1f3ce": ["race car", "racing car"],
  "1f690": ["van", "minivan"], "1f6a6": ["traffic light", "traffic lights"],
  "1f6fb": ["pickup truck", "pick-up truck"],
  "270f": ["pencil", "graphite pencil"], "1f58d": ["wax crayons", "crayons"],
  "1f4cf": ["ruler", "wooden ruler"], "1f4d0": ["set square", "triangle ruler"],
  "2702": ["scissors", "scissors isolated"], "1f4d6": ["open book", "book"],
  "1f4d3": ["notebook", "exercise book"], "1f58a": ["ballpoint pen", "pen"],
  "1f58c": ["paintbrush", "paint brush"], "1f4ce": ["paper clip", "paperclip"],
  "1f9ee": ["abacus", "abacus beads"], "1f30d": ["globe", "terrestrial globe"],
  "1f52c": ["microscope", "light microscope"], "1f5a5": ["desktop computer", "computer"],
  "23f0": ["alarm clock", "twin bell alarm clock"], "1f3eb": ["school building", "école primaire"],
  "1f4cc": ["push pin", "thumbtack"], "1f3b5": null, "26bd": ["football ball", "soccer ball"],
  "1f96a": ["sandwich", "ham sandwich"], "1f4c5": ["calendar", "wall calendar"],
  "1f9e9": ["jigsaw puzzle pieces", "jigsaw puzzle"], "1f3b2": ["dice", "die"],
  "1f9fd": ["sponge", "kitchen sponge"], "1f5d1": ["trash can", "waste bin"],
  "1f522": ["wooden numbers", "number toys"], "1f524": ["alphabet blocks", "wooden letters"],
};

export const ALLOWED = (lic) => /^(cc0|pd|cc-by-\d|cc-by-sa-\d|public domain)/i.test(lic ?? "") && !/nc|nd/i.test(lic);

const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
// Au plus 2 requêtes par seconde en tout, et une requête à l'API toutes les 1,5 s (sinon erreurs 429).
let last = 0;
let lastApi = 0;
export async function get(url) {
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

async function search(q, limit = 30) {
  const p = new URLSearchParams({
    action: "query", format: "json", formatversion: "2", generator: "search", gsrnamespace: "6",
    gsrlimit: String(limit), gsrsearch: q, prop: "imageinfo", iiprop: "url|extmetadata|size|mime",
    iiurlwidth: "250", iiextmetadatafilter: "LicenseShortName|License|Restrictions",
  });
  const data = await (await get(`${API}?${p}`)).json();
  return (data.query?.pages ?? []).sort((a, b) => a.index - b.index).map((pg) => {
    const ii = pg.imageinfo?.[0] ?? {};
    const m = ii.extmetadata ?? {};
    return { title: pg.title, w: ii.width, h: ii.height, mime: ii.mime, thumb: ii.thumburl,
      license: m.License?.value, short: m.LicenseShortName?.value, restrictions: m.Restrictions?.value ?? "" };
  });
}

const usable = (c) => c.mime === "image/jpeg" && ALLOWED(c.license) && Math.min(c.w, c.h) >= 500
  && Math.max(c.w, c.h) / Math.min(c.w, c.h) < 2.2 && !/personality/i.test(c.restrictions);

function concepts() {
  const m = new Map();
  for (const t of Object.values(THEMES)) for (const [e, w] of t.pictures) {
    const k = pictureFile(e);
    if (!m.has(k)) m.set(k, new Set());
    m.get(k).add(w);
  }
  return m;
}

async function main() {
  const all = concepts();
  const out = existsSync(`${WORK}/candidates.json`) ? JSON.parse(readFileSync(`${WORK}/candidates.json`, "utf8")) : {};
  const keys = process.argv.slice(2).length ? process.argv.slice(2) : [...all.keys()].filter((k) => !out[k]);
  const extra = existsSync(`${WORK}/extra-queries.json`) ? JSON.parse(readFileSync(`${WORK}/extra-queries.json`, "utf8")) : {};
  for (const k of keys) {
    const qs = extra[k] ?? QUERIES[k];
    if (qs === undefined) console.warn("pas de requête pour", k);
    if (!qs) continue;
    const picked = [];
    const seen = new Set();
    const variants = [`${qs[0]} incategory:Quality_images`, ...qs];
    const quota = [3, 4, 3];
    for (const [i, q] of variants.entries()) {
      let n = 0;
      for (const c of await search(`${q} filemime:image/jpeg`)) {
        if (picked.length >= PER_CONCEPT || n >= (quota[i] ?? 3)) break;
        if (seen.has(c.title) || !usable(c)) continue;
        seen.add(c.title); picked.push(c); n++;
      }
    }
    const dir = `${WORK}/cand/${k}`;
    rmSync(dir, { recursive: true, force: true });
    mkdirSync(dir, { recursive: true });
    for (const [i, c] of picked.entries()) {
      const buf = Buffer.from(await (await get(c.thumb)).arrayBuffer());
      writeFileSync(`${dir}/${i}.jpg`, buf);
    }
    out[k] = { words: [...all.get(k)], cands: picked.map(({ title, short }) => ({ title, short })) };
    writeFileSync(`${WORK}/candidates.json`, JSON.stringify(out, null, 1));
    console.log(k, [...all.get(k)].join("/"), picked.length);
  }
}

if (import.meta.url === pathToFileURL(process.argv[1]).href) await main();
