// Export PDF vectoriel : chaque page SVG est convertie par svg2pdf.js dans un PDF A4 (jsPDF).
// Les bibliothèques (vendor/, scripts UMD) et la police TTF ne sont chargées qu'au premier export.
const loadScript = (src) =>
  new Promise((resolve, reject) => {
    const s = document.createElement("script");
    s.src = src;
    s.onload = resolve;
    s.onerror = () => reject(new Error(`chargement de ${src}`));
    document.head.append(s);
  });

let libs = null;
// jsPDF d'abord : svg2pdf.js s'appuie sur window.jspdf.
const loadLibs = () =>
  (libs ||= loadScript("vendor/jspdf.umd.min.js")
    .then(() => loadScript("vendor/svg2pdf.umd.min.js"))
    .catch((e) => {
      libs = null;
      throw e;
    }));

async function fontBase64(file) {
  const response = await fetch(`fonts/ttf/${file}.ttf`);
  if (!response.ok) throw new Error(`chargement de la police ${file}`);
  const bytes = new Uint8Array(await response.arrayBuffer());
  let binary = "";
  for (let i = 0; i < bytes.length; i += 0x8000) binary += String.fromCharCode(...bytes.subarray(i, i + 0x8000));
  return btoa(binary);
}

// Andika (jsPDF n'accepte que le TTF) : même nom de famille que dans le SVG, normal et gras.
async function addFont(doc) {
  for (const [weight, style] of [["400", "normal"], ["700", "bold"]]) {
    const file = `andika-${weight}`;
    doc.addFileToVFS(`${file}.ttf`, await fontBase64(file));
    doc.addFont(`${file}.ttf`, "Andika", style);
  }
}

// Pages SVG (render.js) → PDF A4 (Blob).
export async function buildPdf(svgs) {
  await loadLibs();
  const doc = new window.jspdf.jsPDF({ unit: "mm", format: "a4", compress: true });
  await addFont(doc);
  for (const [i, svg] of svgs.entries()) {
    if (i > 0) doc.addPage();
    await doc.svg(svg, { x: 0, y: 0, width: 210, height: 297 });
  }
  return doc.output("blob");
}
