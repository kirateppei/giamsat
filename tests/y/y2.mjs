import { run } from "../harness.mjs";
import { full } from "../data_gen.mjs";
const TZ=process.env.TZ;
const at = async (nowIso, over={}, steps=[["h","pageHome()"]]) => run(full(over), {log:false, now:Date.parse(nowIso), steps});
console.log("TZ="+TZ);
// 1. bxXlHet / bxTime quanh đổi năm
const cases=[["2027-01-02","2027-01-02T23:59:00+07:00"],["2027-01-02","2027-01-03T00:00:30+07:00"],
 ["2026-12-31 23:00","2026-12-31T22:59:00+07:00"],["2026-12-31 23:00","2026-12-31T23:01:00+07:00"],
 ["2026-12-31T23:00:00","2026-12-31T23:01:00+07:00"],["2027-01-02T08:00:00.123456","2027-01-02T07:59:00+07:00"],["2027-01-02T08:00:00.123456","2027-01-02T08:01:00+07:00"],
 ["2027-01-02T08:00:00.123456+07:00","2027-01-02T08:01:00+07:00"],["2027-01-02T01:00:00Z","2027-01-02T07:59:00+07:00"],["2027-01-02T01:00:00Z","2027-01-02T08:01:00+07:00"],
 ["2027-01-02 08:00","2027-01-02T08:01:00+07:00"],["02/01/2027","2027-01-03T00:01:00+07:00"]];
for (const [u,n] of cases) { const r=await at(n,{},[]); const x={xl:{until:u,at:"2026-12-31T23:00:00",who:"K"}};
  console.log(`  xl.until=${JSON.stringify(u)} lúc ${n} -> hết hạn=${r.w.bxXlHet(x)} | bxTime(until)="${r.w.eval("bxTime("+JSON.stringify(u)+")")}"`); r.dom.window.close(); }
// 2. Microseconds: new Date parse?
console.log("  Date('2027-01-02T08:00:00.123456+07:00') =", new Date("2027-01-02T08:00:00.123456+07:00").toISOString?.());
// 3. Stale
const live = r => r.doc.querySelector("#stale").textContent||"(không)";
for (const [ts,n,night] of [["2026-12-31T23:55:00+07:00","2027-01-01T00:35:00+07:00",0],["2026-12-31T23:55:00+07:00","2027-01-01T00:36:00+07:00",0],
  ["2026-12-31T23:55:00+07:00","2027-01-01T01:55:00+07:00",1],["2026-12-31T23:55:00+07:00","2027-01-01T01:56:00+07:00",1],
  ["2026-12-31 23:55:00","2027-01-01T01:56:00+07:00",1],["2026-12-31T16:55:00Z","2027-01-01T01:56:00+07:00",1],["2026-12-31T23:55:00.999999","2027-01-01T01:56:00+07:00",1],
  ["2027-01-01T06:00:00+0700","2027-01-01T06:05:00+07:00",0],["2027-01-01T06:00","2027-01-01T06:05:00+07:00",0],["2027-1-1 6:00:00","2027-01-01T06:05:00+07:00",0],
  ["2027-01-01T06:10:00","2027-01-01T06:05:00+07:00",0]]) {
  const r=await at(n,{ts,night}); console.log(`  stale ts=${ts} night=${night} xem ${n} -> ${live(r)} | side: ${r.doc.querySelector("#liveSide").textContent.trim()}`); r.dom.window.close(); }
// 3b. updStale theo thời gian trôi: mở 00:30 (ok), sau 10 phút đồng hồ -> 00:40 (>40p)
{ const r=await at("2027-01-01T00:30:00+07:00",{ts:"2026-12-31T23:55:00+07:00",night:0}); const RD=Object.getPrototypeOf(r.w.Date); 
  const f=r.w.__iv.find(x=>x[1]===60000)[0]; const n0=r.w.Date.now(); r.w.Date.now=()=>n0+6*60000; f(); console.log("  sau 6 phút (00:36) updStale ->", live(r)); r.dom.window.close(); }
// 4. a7 null/0/""/undefined
{ const D=full(); D.stations[0].a7=null; D.stations[1].a7=0; D.stations[5].a7=""; delete D.stations[3].a7; D.stations[4].a7="abc";
  const r=await run(D,{log:false,steps:[["hs","PS='ngay';pagePerf()"]]});
  for (const tr of r.doc.querySelectorAll("#view table.rsp tbody tr")) console.log("  a7:", tr.children[1].querySelector("b").textContent.slice(0,22).padEnd(22), "| TB7=", tr.children[3].textContent, "| hôm nay=", tr.children[2].textContent);
  r.dom.window.close(); }
process.exit(0);
