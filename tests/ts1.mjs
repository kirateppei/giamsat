// Kiểm tra số liệu cũ / tự cập nhật / giữ PIN
import { run } from "./harness.mjs";
import { full } from "./data_gen.mjs";
import { encrypt } from "./enc.mjs";
const H = t => console.log("\n##### " + t);
const sleep = ms => new Promise(r => setTimeout(r, ms));
const DAY = Date.parse("2026-12-29T10:00:00+07:00"), NIGHT = Date.parse("2026-12-29T23:00:00+07:00");
const ago = (now, m) => new Date(now - m * 60000).toISOString();
const setNow = (w, ms) => { const RD = Object.getPrototypeOf(w.Date); const off = ms - RD.now(); w.Date = class extends RD { constructor(...a) { super(...(a.length ? a : [RD.now() + off])); } static now() { return RD.now() + off; } }; };
const st = r => ({ stale: r.doc.querySelector("#stale").textContent || "(trống)", on: r.doc.querySelector("#stale").classList.contains("on"), side: r.doc.querySelector("#liveSide").textContent.trim(), stamp: r.doc.querySelector("#stampSide").textContent });
const pr = (lbl, r) => { const s = st(r); console.log(lbl.padEnd(18), "| banner:", s.on ? "ON " : "off", s.stale, "| side:", s.side, "| stamp:", s.stamp); };
const ivf = (r, ms) => r.w.__iv.find(x => x[1] === ms)[0];
const countDerive = w => { const s = w.crypto.subtle, o = s.deriveKey.bind(s); w.__derive = 0; s.deriveKey = (...a) => { w.__derive++; return o(...a); }; };

H("1. Tuổi số liệu 30/45/130 phút, ngày và đêm");
for (const [lbl, now, night] of [["ngày", DAY, 0], ["đêm", NIGHT, 1]])
  for (const a of [30, 45, 130]) { const r = await run(full({ ts: ago(now, a), night }), { log: false, now, steps: [["h", "pageHome()"]] }); pr(`${lbl} ${a}p`, r); }

H("2. Trang mở 3 giờ, máy chủ ngừng cập nhật (fetch trả bản cũ)");
{ const r = await run(full({ ts: ago(DAY, 5) }), { log: false, now: DAY, steps: [["h", "pageHome()"]] });
  const ref = () => r.w.eval('refresh()'), up = ivf(r, 60000); let changes = 0, sideChanges = 0;
  new r.w.MutationObserver(() => changes++).observe(r.doc.querySelector("#stale"), { childList: true, characterData: true, subtree: true });
  new r.w.MutationObserver(() => sideChanges++).observe(r.doc.querySelector("#liveSide"), { childList: true, subtree: true });
  for (let m = 1; m <= 180; m++) { setNow(r.w, DAY + m * 60000); if (m % 2 === 0) { await ref(); } up(); if ([30, 36, 37, 60, 120, 180].includes(m)) pr(`+${m}p`, r); }
  console.log("Số lần #stale (role=status) đổi chữ trong 180 phút:", changes, "| #liveSide bị ghi lại:", sideChanges, "| fetch:", r.w.__fetchCount);
}

H("3. Mất mạng rồi có lại");
{ const r = await run(full({ ts: ago(DAY, 5) }), { log: false, now: DAY, steps: [["h", "pageHome()"]] }); const ref = () => r.w.eval('refresh()');
  r.w.__fetchFail = true; await ref(); pr("mất mạng", r);
  r.w.__fetchFail = false; await ref(); pr("có lại (bản cũ)", r);
  r.w.__fetchFail = true; await ref(); r.w.__fetchFail = false; r.w.__enc = await encrypt(full({ ts: ago(DAY, 1), luc: "09:59 29/12" }), "test-pin", 1000); await ref(); pr("có lại (bản mới)", r);
}

H("4. Số liệu mới khi đang mở rộng danh sách lỗi (.ichips.all)");
{ const r = await run(full({ ts: ago(DAY, 5), luc: "09:55 29/12" }), { log: false, now: DAY, steps: [["h", "F='';pageHome()"]] }); const ref = () => r.w.eval('refresh()'), up = ivf(r, 60000);
  const more = r.doc.querySelector("#view .ichip.more:not(.less)"); more.click(); console.log("mở rộng:", !!r.doc.querySelector(".ichips.all"));
  r.doc.querySelector("#view").firstElementChild.dataset.old = "1";
  r.w.__enc = await encrypt(full({ ts: ago(DAY, 1), luc: "09:59 29/12", ten_cong_ty: "HMT MOI" }), "test-pin", 1000);
  await ref(); console.log("sau refresh: D.luc =", r.w.eval("D.luc"), "| view cũ còn:", r.doc.querySelector("#view").firstElementChild?.dataset.old === "1", "| PENDING:", r.w.eval("PENDING")); pr("đang mở rộng", r);
  // để mở rộng 3 giờ, máy chủ vẫn gửi số mới đều
  for (let m = 10; m <= 180; m += 10) { setNow(r.w, DAY + m * 60000); r.w.__enc = await encrypt(full({ ts: ago(DAY + m * 60000, 2), luc: "mới+" + m }), "test-pin", 1000); await ref(); up(); }
  console.log("sau 3 giờ: view cũ còn:", r.doc.querySelector("#view").firstElementChild?.dataset.old === "1", "| tên trên trang:", r.doc.querySelector("#brandName").textContent); pr("3 giờ sau", r);
  r.doc.querySelector("#view .ichip.more.less").click(); console.log("thu gọn: vẽ lại ngay?", r.doc.querySelector("#view").firstElementChild?.dataset.old !== "1");
  await ref(); console.log("refresh kế (số chưa đổi): vẽ lại?", r.doc.querySelector("#view").firstElementChild?.dataset.old !== "1"); pr("sau thu gọn", r);
}

H("5. Cùng iv/salt nhưng ct khác; cùng nguyên bản");
{ const r = await run(full({ ts: ago(DAY, 5) }), { log: false, now: DAY, steps: [["h", "pageHome()"]] }); const ref = () => r.w.eval('refresh()'); countDerive(r.w);
  const { webcrypto: C } = await import("node:crypto");
  const encWith = async (obj, saltB, ivB) => { const salt = Buffer.from(saltB, "base64"), iv = Buffer.from(ivB, "base64");
    const base = await C.subtle.importKey("raw", new TextEncoder().encode("test-pin"), "PBKDF2", false, ["deriveKey"]);
    const key = await C.subtle.deriveKey({ name: "PBKDF2", salt, iterations: 1000, hash: "SHA-256" }, base, { name: "AES-GCM", length: 256 }, false, ["encrypt"]);
    const ct = Buffer.from(await C.subtle.encrypt({ name: "AES-GCM", iv }, key, new TextEncoder().encode(JSON.stringify(obj)))).toString("base64"); return { v: 1, iter: 1000, salt: saltB, iv: ivB, ct }; };
  const e0 = r.w.__enc || null;
  const first = await encrypt(full({ ts: ago(DAY, 4), luc: "A" }), "test-pin", 1000); r.w.__enc = first; await ref(); console.log("bản A:", r.w.eval("D.luc"), "derive:", r.w.__derive);
  r.w.__enc = await encWith(full({ ts: ago(DAY, 3), luc: "B" }), first.salt, first.iv); await ref(); console.log("cùng iv+salt, ct khác:", r.w.eval("D.luc"), "derive:", r.w.__derive);
  const n = r.w.__fetchCount; await ref(); console.log("y hệt: D.luc", r.w.eval("D.luc"), "derive:", r.w.__derive, "fetch+", r.w.__fetchCount - n);
  r.w.__enc = { ...first, ct: first.ct.slice(0, -8) + "AAAAAAA=" }; await ref(); pr("ct hỏng", r);
}

H("6. Máy chủ đổi PIN khi trang đang mở, rồi đổi lại");
{ const r = await run(full({ ts: ago(DAY, 5) }), { log: false, now: DAY, preStore: "test-pin", steps: [["h", "pageHome()"]] }); const ref = () => r.w.eval('refresh()'); countDerive(r.w);
  r.w.__enc = await encrypt(full({ ts: ago(DAY, 2) }), "pin-moi", 1000); await ref(); pr("PIN đổi", r); console.log("  derive:", r.w.__derive, "| PIN nhớ:", r.w.localStorage.getItem("hmt_pin:/hmt/"));
  await ref(); await ref(); console.log("  2 lần nữa, derive:", r.w.__derive);
  setNow(r.w, DAY + 60 * 60000); ivf(r, 60000)(); pr("PIN đổi +60p", r);
  r.w.__enc = await encrypt(full({ ts: ago(DAY + 60 * 60000, 1), luc: "đổi lại" }), "test-pin", 1000); await ref(); pr("đổi lại", r); console.log("  derive:", r.w.__derive);
}

H("7. Sai PIN lúc mở, rồi nhập đúng");
{ const r = await run(full({ ts: ago(DAY, 5) }), { log: false, now: DAY, encPin: "khac", preStore: "test-pin" }); await sleep(200);
  console.log("err:", r.doc.querySelector("#err").textContent, "| PIN nhớ:", r.w.localStorage.getItem("hmt_pin:/hmt/"));
  r.w.__enc = await encrypt(full({ ts: ago(DAY, 5) }), "test-pin", 1000); r.doc.querySelector("#pin").value = "test-pin"; r.doc.querySelector("#go").click(); await sleep(300);
  console.log("nhập đúng: mở được:", !r.doc.querySelector("#app").classList.contains("hidden"), "| PIN nhớ:", r.w.localStorage.getItem("hmt_pin:/hmt/"), "| remember:", r.doc.querySelector("#remember").checked);
}

H("8. Mất mạng lúc mở trang (PIN đã nhớ), rồi mạng có lại");
{ const r = await run(full({ ts: ago(DAY, 5) }), { log: false, now: DAY, fetchFail: true, preStore: "test-pin" }); await sleep(200);
  console.log("err:", r.doc.querySelector("#err").textContent, "| PIN nhớ:", r.w.localStorage.getItem("hmt_pin:/hmt/"));
  r.w.__fetchFail = false; // harness fetchFail cố định -> thay fetch
  const enc = await encrypt(full({ ts: ago(DAY, 5) }), "test-pin", 1000); r.w.fetch = async () => { r.w.__fetchCount++; return { ok: true, status: 200, json: async () => JSON.parse(JSON.stringify(enc)) }; };
  const n = r.w.__fetchCount; for (const [f] of r.w.__iv) await f(); r.doc.dispatchEvent(new r.w.Event("visibilitychange")); await sleep(300);
  console.log("mạng có lại, gọi mọi interval + visibilitychange: fetch thêm", r.w.__fetchCount - n, "| còn màn PIN:", r.doc.querySelector("#app").classList.contains("hidden"));
  r.doc.querySelector("#go").click(); await sleep(300); console.log("bấm Xem (ô trống): mở được:", !r.doc.querySelector("#app").classList.contains("hidden"));
}

H("9. Tab ẩn rồi hiện");
{ const r = await run(full({ ts: ago(DAY, 5) }), { log: false, now: DAY, steps: [["h", "pageHome()"]] }); const ref = () => r.w.eval('refresh()');
  let hidden = true; Object.defineProperty(r.doc, "hidden", { get: () => hidden, configurable: true });
  const tick = r.w.__iv.find(x => x[1] === 120000 && x[0] !== ref)?.[0] || ref; // interval bọc (!document.hidden)
  let n = r.w.__fetchCount; for (const [f, ms] of r.w.__iv) if (ms === 120000) await f(); await sleep(20); console.log("ẩn: interval 2 phút gọi fetch thêm", r.w.__fetchCount - n);
  setNow(r.w, DAY + 30 * 1000); hidden = false; n = r.w.__fetchCount; r.doc.dispatchEvent(new r.w.Event("visibilitychange")); await sleep(50); console.log("hiện sau 30 giây: fetch", r.w.__fetchCount - n);
  setNow(r.w, DAY + 3 * 3600000); r.w.__enc = await encrypt(full({ ts: ago(DAY + 3 * 3600000, 2), luc: "mới" }), "test-pin", 1000);
  hidden = true; ivf(r, 60000)(); pr("ẩn 3 giờ", r); hidden = false; n = r.w.__fetchCount; r.doc.dispatchEvent(new r.w.Event("visibilitychange")); await sleep(100); console.log("hiện sau 3 giờ: fetch", r.w.__fetchCount - n); pr("hiện lại", r);
}

H("10. ts thiếu/sai dạng");
for (const ts of [null, "29/12/2026 10:05", Math.floor((DAY - 5 * 60000) / 1000), DAY - 5 * 60000, "2026-12-29T09:55:00.123456", "2026-12-29T02:55:00.123456Z", "2026-12-29 09:55:00.5", new Date(DAY + 90 * 60000).toISOString()]) {
  const r = await run(full({ ts }), { log: false, now: DAY, steps: [["h", "pageHome()"]] }); pr(JSON.stringify(ts).slice(0, 30), r); }

H("11. Thiếu D.luc / D.may khi lỗi tải");
{ const D = full({ ts: ago(DAY, 5) }); delete D.luc; delete D.may; const r = await run(D, { log: false, now: DAY, steps: [["h", "pageHome()"]] }); pr("không lỗi", r);
  r.w.__fetchFail = true; await r.w.eval('refresh()'); pr("lỗi tải", r); }

H("12. Hai lần refresh chồng nhau; ngoại lệ giữa chừng");
{ const r = await run(full({ ts: ago(DAY, 5) }), { log: false, now: DAY, steps: [["h", "pageHome()"]] }); const ref = () => r.w.eval('refresh()');
  const enc = await encrypt(full({ ts: ago(DAY, 1), luc: "chậm" }), "test-pin", 1000); let rel; const gate = new Promise(x => rel = x);
  r.w.fetch = async () => { r.w.__fetchCount++; await gate; return { ok: true, status: 200, json: async () => JSON.parse(JSON.stringify(enc)) }; };
  const n = r.w.__fetchCount; const p1 = ref(), p2 = ref(); r.doc.dispatchEvent(new r.w.Event("visibilitychange")); rel(); await p1; await p2; console.log("chồng nhau: fetch", r.w.__fetchCount - n, "| D.luc", r.w.eval("D.luc"), "| LOADING", r.w.eval("LOADING"));
  r.w.fetch = async () => ({ ok: true, status: 200, json: async () => { throw new SyntaxError("Unexpected end of JSON input"); } }); await ref(); pr("JSON hỏng", r); console.log("  LOADING", r.w.eval("LOADING"));
  r.w.fetch = async () => ({ ok: false, status: 404, json: async () => ({}) }); await ref(); pr("404", r);
  r.w.fetch = () => { throw new Error("sync"); }; await ref(); console.log("  ném đồng bộ: LOADING", r.w.eval("LOADING"));
  // dữ liệu giải mã được nhưng sai dạng (mảng)
  const arr = await encrypt([1, 2], "test-pin", 1000); r.w.fetch = async () => ({ ok: true, status: 200, json: async () => JSON.parse(JSON.stringify(arr)) });
  await ref(); pr("sai dạng lần 1", r); await ref(); pr("sai dạng lần 2", r);
}

H("13. PBKDF2: số lần tính lại khoá");
{ const r = await run(full({ ts: ago(DAY, 5) }), { log: false, now: DAY, steps: [["h", "pageHome()"]] }); const ref = () => r.w.eval('refresh()'); countDerive(r.w);
  for (let i = 0; i < 5; i++) await ref(); console.log("5 lần số không đổi: derive", r.w.__derive);
  for (let i = 0; i < 3; i++) { r.w.__enc = await encrypt(full({ ts: ago(DAY, 1), luc: "v" + i }), "test-pin", 1000); await ref(); } console.log("3 bản mới (salt mới mỗi bản): derive", r.w.__derive);
  console.log("keyCache số khoá giữ:", r.w.eval("Object.keys(keyCache).length"));
}
process.exit(0);
