import { run } from "../harness.mjs";
import { full } from "../data_gen.mjs";
const r=await run(full(),{log:false,steps:[["h","pageHome()"]]});
const N=Date.now();
for (const [lab,ts] of [["giây epoch -5'",Math.floor(N/1000)-300],["ms epoch -50'",N-50*60000],["tương lai +30'",N+30*60000],["tương lai +5'",N+5*60000],["chuỗi số giây",String(Math.floor(N/1000))],["-44'",N-44*60000],["-125'",N-125*60000],["0",0],["rỗng",""]]) {
  r.w.eval(`D.ts=${JSON.stringify(ts)};updStale()`); console.log(lab.padEnd(16),"|",r.doc.querySelector("#stale").textContent,"|",r.doc.querySelector("#liveSide").textContent.trim()); }
process.exit(0);
