import { run } from "./harness.mjs";
import { full } from "./data_gen.mjs";
const DAY = Date.parse("2026-12-29T10:00:00+07:00");
const r = await run(full({ ts: new Date(DAY-5*60000).toISOString() }), { log: false, now: DAY, steps: [["h","pageHome()"]] });
r.w.fetch = (u, o) => new Promise((_, rej) => o.signal.addEventListener("abort", () => rej(new r.w.DOMException("aborted", "AbortError"))));
const t = Date.now(); const p = r.w.eval("refresh()"); await new Promise(x=>setTimeout(x,1000));
console.log("đang treo: LOADING", r.w.eval("LOADING")); await p;
console.log("sau", ((Date.now()-t)/1000).toFixed(1), "giây: LOADING", r.w.eval("LOADING"), "| banner:", r.doc.querySelector("#stale").textContent);
process.exit(0);
