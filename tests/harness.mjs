// Chạy index.html + bang_xu_ly.js trong jsdom với data.json giả đã mã hoá
import fs from "node:fs";
import { webcrypto } from "node:crypto";
import { JSDOM, VirtualConsole } from "jsdom";
import { encrypt } from "./enc.mjs";

const SRC = new URL("../", import.meta.url).pathname;   // index.html, bang_xu_ly.js ở thư mục gốc của nhánh
export async function run(D, { pin = "test-pin", iter = 1000, encPin, width = 1280, fetchFail = false, steps, log = true, now } = {}, opts = arguments[1] || {}) {
  const enc = await encrypt(D, encPin || pin, iter);
  let html = fs.readFileSync(SRC + "index.html", "utf8");
  const bx = fs.readFileSync(SRC + "bang_xu_ly.js", "utf8");
  html = html.replace('<script src="bang_xu_ly.js"></script>', () => "<script>" + bx + "</script>");
  const errors = [];
  const vc = new VirtualConsole();
  vc.on("jsdomError", e => errors.push("jsdomError: " + (e.detail?.message || e.message)));
  vc.on("error", (...a) => errors.push("console.error: " + a.join(" ")));
  const dom = new JSDOM(html, {
    url: "https://example.test/hmt/", runScripts: "dangerously", pretendToBeVisual: true, virtualConsole: vc,
    beforeParse(w) {
      Object.defineProperty(w, "crypto", { value: webcrypto, configurable: true });
      w.TextEncoder = TextEncoder; w.TextDecoder = TextDecoder;
      w.innerWidth = width; w.__iv = []; const SI = w.setInterval.bind(w); w.setInterval = (f, ms) => { w.__iv.push([f, ms]); return SI(f, ms); };
      if (opts.preStore) w.localStorage.setItem("hmt_pin:/hmt/", opts.preStore);
      w.__fetchCount = 0; if (opts.failFirst) w.__fetchFail = true; if (opts.vw) Object.defineProperty(w.HTMLElement.prototype, "clientWidth", { configurable: true, get() { return this.id === "view" ? (w.__vw ?? opts.vw) : 0; } });
      w.fetch = async () => { w.__fetchCount++; if (fetchFail || w.__fetchFail) throw new TypeError("Failed to fetch"); const e = w.__enc || enc; return { ok: true, status: 200, json: async () => JSON.parse(JSON.stringify(e)) }; };
      w.addEventListener("error", e => errors.push("window.error: " + e.message));
      w.addEventListener("unhandledrejection", e => errors.push("unhandledrejection: " + (e.reason && e.reason.message)));
      if (now) { const RD = w.Date; const off = now - RD.now(); w.Date = class extends RD { constructor(...a) { super(...(a.length ? a : [RD.now() + off])); } static now() { return RD.now() + off; } }; }
    },
  });
  const w = dom.window, doc = w.document;
  const sleep = ms => new Promise(r => setTimeout(r, ms));
  if (!opts.preStore) { doc.querySelector("#pin").value = pin; doc.querySelector("#go").click(); }
  for (let i = 0; i < 200 && !doc.querySelector("#app:not(.hidden)") && !/Sai|Không|Chưa/.test(doc.querySelector("#err").textContent); i++) await sleep(20);
  const out = { encrypt, errors, pages: {}, err: doc.querySelector("#err").textContent, w, doc, dom };
  const scan = (name) => {
    const view = doc.querySelector("#view"), txt = (view?.textContent || "") + " | " + doc.querySelector("#liveSide").textContent;
    const htmlv = view?.innerHTML || "";
    const bad = [];
    for (const re of [/NaN/g, /undefined/g, /\[object Object\]/g, /\bnull\b/g, /Infinity/g]) { const m = txt.match(re); if (m) bad.push(`${re.source}×${m.length} (text)`); else if (htmlv.match(re)) bad.push(`${re.source} (html attr)`); }
    if (/Mất kết nối/i.test(txt)) bad.push("chữ 'Mất kết nối'");
    const inj = doc.querySelectorAll("#view img[src='x'], #view [onmouseover], #view b b").length; // thẻ lạ do không escape
    out.pages[name] = { bad, inj, text: txt.replace(/\s+/g, " "), html: htmlv };
    if (log) console.log(`  [${name}] ${bad.length ? "⚠ " + bad.join(", ") : "ok"}${inj ? " | thẻ HTML lạ chèn vào: " + inj : ""}`);
  };
  const go = async (name, code) => {
    const n = errors.length;
    try { w.eval(code); } catch (e) { errors.push(`[${name}] THROW: ${e.constructor.name}: ${e.message}`); }
    await sleep(5);
    if (errors.length > n && log) console.log(`  [${name}] LỖI: ` + errors.slice(n).join(" || "));
    scan(name);
  };
  out.go = go;
  if (doc.querySelector("#app.hidden")) { if (log) console.log("  KHÔNG MỞ ĐƯỢC: err=", out.err, errors); return out; }
  const S = steps || [
    ["home", "F='';CTY='';pageHome()"],
    ["home-filter-off", "F='off';pageHome();F=''"],
    ["suco-bang", "IV='bang';pageInc()"], ["suco-ut", "IV='ut';pageInc()"], ["suco-ds", "IV='ds';IT='cho';pageInc()"], ["suco-xong", "IV='ds';IT='xong';pageInc()"], ["suco-nt", "IV='nt';pageInc()"],
    ["thang", "MC='';pageMonth()"], ["hieusuat", "PS='ngay';pagePerf()"], ["hieusuat-thang", "PS='thang';pagePerf()"],
    ["baotri-bt", "MT='bt';pageMaint()"], ["baotri-kho", "MT='kho';pageMaint()"], ["baotri-td", "MT='td';pageMaint()"], ["truc", "D.truc&&pageDuty()"],
    ...(D.stations || []).map((s, i) => [`tram${i}`, `pageStation(D.stations[${i}])`]),
  ];
  for (const [n, c] of S) await go(n, c);
  return out;
}
