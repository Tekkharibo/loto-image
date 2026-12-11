// Petits outils d'interface partagés par les modes : éléments, plein écran, voix, QR code, confirmation.
import qrcode from "../vendor/qrcode.mjs";
import { pictureUrl } from "./picture.js";

export const $ = (id) => document.getElementById(id);

export function h(tag, attrs = {}, ...children) {
  const node = document.createElement(tag);
  for (const [k, v] of Object.entries(attrs)) {
    if (v === undefined || v === null || v === false) continue;
    if (k.startsWith("on")) node.addEventListener(k.slice(2), v);
    else if (k === "dataset") Object.assign(node.dataset, v);
    else node.setAttribute(k, v === true ? "" : v);
  }
  node.append(...children);
  return node;
}

// `look` : apparence de la partie ({ style, blackWhite }) ; l'écran garde toujours la couleur.
export const pictureImg = (picture, word, look = {}, attrs = {}) =>
  h("img", { src: pictureUrl(picture, { style: look.style }), alt: word, draggable: "false", ...attrs });

export function toggleFullscreen(el = document.documentElement) {
  if (document.fullscreenElement || document.webkitFullscreenElement) {
    (document.exitFullscreen ?? document.webkitExitFullscreen)?.call(document);
    return;
  }
  const request = el.requestFullscreen ?? el.webkitRequestFullscreen;
  if (request) Promise.resolve(request.call(el)).catch(() => {});
}

// Annonce du dessin tiré par la synthèse vocale du navigateur (voix française si disponible).
export function speak(word) {
  const synth = window.speechSynthesis;
  if (!synth || typeof SpeechSynthesisUtterance !== "function") return;
  const utterance = new SpeechSynthesisUtterance(word);
  utterance.lang = "fr-FR";
  const voice = synth.getVoices().find((v) => v.lang?.toLowerCase().startsWith("fr"));
  if (voice) utterance.voice = voice;
  utterance.rate = 0.9;
  synth.cancel();
  synth.speak(utterance);
}

// QR code en SVG (qrcode-generator, MIT) : un carré noir par module.
export function qrSvg(text) {
  const qr = qrcode(0, "M");
  qr.addData(text);
  qr.make();
  const n = qr.getModuleCount();
  let path = "";
  for (let r = 0; r < n; r++) for (let c = 0; c < n; c++) if (qr.isDark(r, c)) path += `M${c + 4} ${r + 4}h1v1h-1z`;
  const ns = "http://www.w3.org/2000/svg";
  const svg = document.createElementNS(ns, "svg");
  svg.setAttribute("viewBox", `0 0 ${n + 8} ${n + 8}`);
  svg.setAttribute("shape-rendering", "crispEdges");
  svg.setAttribute("role", "img");
  svg.setAttribute("aria-label", "QR code");
  const bg = document.createElementNS(ns, "rect");
  bg.setAttribute("width", n + 8);
  bg.setAttribute("height", n + 8);
  bg.setAttribute("fill", "#fff");
  const p = document.createElementNS(ns, "path");
  p.setAttribute("d", path);
  svg.append(bg, p);
  return svg;
}

// Fenêtre « QR code » plein écran, à projeter pour que les tablettes rejoignent la partie.
export function showQr(url, caption) {
  const overlay = $("qrOverlay");
  $("qrCaption").textContent = caption;
  $("qrImage").replaceChildren(qrSvg(url));
  const link = $("qrUrl");
  link.href = url;
  link.textContent = url;
  overlay.hidden = false;
  const close = () => {
    overlay.hidden = true;
    document.removeEventListener("keydown", onKey);
  };
  const onKey = (e) => e.key === "Escape" && close();
  document.addEventListener("keydown", onKey);
  $("qrClose").onclick = close;
  overlay.onclick = (e) => e.target === overlay && close();
}

// Bouton à deux temps (pas de boîte de dialogue du navigateur) : le premier clic demande confirmation.
export function confirmButton(button, action, label = "Confirmer ?") {
  const original = button.textContent;
  let timer = null;
  button.addEventListener("click", () => {
    if (button.dataset.confirm) {
      clearTimeout(timer);
      delete button.dataset.confirm;
      button.textContent = original;
      action();
      return;
    }
    button.dataset.confirm = "1";
    button.textContent = label;
    timer = setTimeout(() => {
      delete button.dataset.confirm;
      button.textContent = original;
    }, 3000);
  });
}

// Copie dans le presse-papiers ; renvoie false si le navigateur refuse.
export async function copyText(text) {
  try {
    await navigator.clipboard.writeText(text);
    return true;
  } catch (_) {
    return false;
  }
}
