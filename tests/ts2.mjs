import { run } from "./harness.mjs";
import { full } from "./data_gen.mjs";
import { encrypt } from "./enc.mjs";
import { webcrypto as C } from "node:crypto";
const H = t => console.log("\n##### " + t);
const sleep = ms => new Promise(r => setTimeout(r, ms));
const DAY = Date.parse("2026-12-29T10:00:00+07:00");
const ago = (now, m) => new Date(now - m * 60000).toISOString();
const setNow = (w, ms) => { const RD = Object.getPrototypeOf(w.Date); const off = ms - RD.now(); w.Date = class extends RD { constructor(...a) { super(...(a.length ? a : [RD.now() + off])); } static now() { return RD.now() + off; } }; };
const st = r => `banner:${r.doc.querySelector("#stale").classList.contains("on") ? "ON " + r.doc.querySelector("#stale").textContent : "off"} | side:${r.doc.querySelector("#liveSide").textContent.trim()}`;

H("A. Form xử lý (.bx-in) đang mở: số mới bị hoãn tới khi nào?");
{ const r = await run(full({ ts: ago(DAY, 5), luc: "cũ" }), { log: false, now: DAY, steps: [["b", "IV='bang';pageInc()"]] });
  const ref = () => r.w.eval("refresh()"); const btn = [...r.doc.querySelectorAll("#view button, #view [onclick]")].find(b => /xử lý/i.test(b.textContent));
  if (btn) btn.click(); await sleep(20); console.log("form mở (.bx-in):", !!r.doc.querySelector(".bx-in"));
  if (!r.doc.querySelector(".bx-in")) r.doc.querySelector("#view").insertAdjacentHTML("beforeend", '<textarea class="bx-in"></textarea>');
  for (let m = 10; m <= 120; m += 10) { setNow(r.w, DAY + m * 60000); r.w.__enc = await encrypt(full({ ts: ago(DAY + m * 60000, 1), luc: "mới" + m }), "test-pin", 1000); await ref(); }
  console.log("2 giờ sau: stamp trên trang:", r.doc.querySelector("#stampSide").textContent, "| D.luc:", r.w.eval("D.luc"), "|", st(r)); }

H("B. Ô 'Xem từng trạm' (details.bx-kids) đang mở khi có số mới");
{ const D = full({ ts: ago(DAY, 5) }); const r = await run(D, { log: false, now: DAY, steps: [["b", "IV='bang';pageInc()"]] });
  const d = r.doc.querySelector("#view details.bx-kids"); if (!d) console.log("(dữ liệu giả không có bx-kids)"); else { d.open = true;
  r.w.__enc = await encrypt(full({ ts: ago(DAY, 1), luc: "mới" }), "test-pin", 1000); await r.w.eval("refresh()");
  console.log("sau số mới: còn mở?", !!r.doc.querySelector("#view details.bx-kids[open]")); } }

H("C. ts tương lai (giờ máy ghi kèm Z sai múi) rồi máy chủ ngừng 3 giờ");
{ const r = await run(full({ ts: "2026-12-29T09:55:00Z" }), { log: false, now: DAY, steps: [["h", "pageHome()"]] });
  console.log("tuổi (phút):", r.w.eval("ageMin()"), "|", st(r));
  setNow(r.w, DAY + 180 * 60000); await r.w.eval("refresh()"); r.w.__iv.find(x => x[1] === 60000)[0](); console.log("+3 giờ: tuổi", r.w.eval("ageMin()"), "|", st(r)); }

H("D. Mở lại trang sau khi máy chủ đổi PIN (PIN cũ đã nhớ)");
{ const r = await run(full({ ts: ago(DAY, 5) }), { log: false, now: DAY, encPin: "pin-moi", preStore: "test-pin" }); await sleep(200);
  console.log("err:", r.doc.querySelector("#err").textContent, "| PIN nhớ:", r.w.localStorage.getItem("hmt_pin:/hmt/")); }

H("E. Bấm Xem 2 lần liền (PIN đã nhớ đang tự mở)");
{ let derive = 0; const o = C.subtle.deriveKey.bind(C.subtle);
  const enc = await encrypt(full({ ts: ago(DAY, 5) }), "test-pin", 1000);
  const r = await run(full({ ts: ago(DAY, 5) }), { log: false, now: DAY, preStore: "test-pin" });
  C.subtle.deriveKey = (...a) => { derive++; return o(...a); };
  r.w.eval("D=null"); r.doc.querySelector("#lock").classList.remove("hidden"); r.w.__enc = enc; const n = r.w.__fetchCount;
  r.doc.querySelector("#go").click(); r.doc.querySelector("#go").click(); await sleep(300); C.subtle.deriveKey = o;
  console.log("2 lần bấm: fetch", r.w.__fetchCount - n, "| PBKDF2", derive, "| lỗi:", r.errors.filter(e => !/scrollTo/.test(e))); }

H("F. Thời gian PBKDF2 200000 vòng (Node trên máy này)");
{ const base = await C.subtle.importKey("raw", new TextEncoder().encode("1234"), "PBKDF2", false, ["deriveKey"]);
  const t = performance.now(); for (let i = 0; i < 3; i++) await C.subtle.deriveKey({ name: "PBKDF2", salt: C.getRandomValues(new Uint8Array(16)), iterations: 200000, hash: "SHA-256" }, base, { name: "AES-GCM", length: 256 }, false, ["decrypt"]);
  console.log("trung bình:", ((performance.now() - t) / 3).toFixed(0), "ms/lần"); }
process.exit(0);
