import { run } from "./harness.mjs";
import { full } from "./data_gen.mjs";
{ const D=full(); D.stations[0].v=null; delete D.stations[0].rep; const r=await run(D,{log:false,steps:[["t","location.hash='#tram='+encodeURIComponent('sungrow|1001');safeRoute()"]]}); console.log("F lỗi:",r.errors); }
{ const D=full(); delete D.events; const r=await run(D,{log:false,steps:[["h","safeRoute()"]]}); console.log("không events:",r.pages.h.text.slice(0,100), r.errors); }
for (const [n,c] of [["perf","PS='ngay';pagePerf()"],["tram","location.hash='#tram='+encodeURIComponent('sungrow|1001');safeRoute()"],["thang","MC='';pageMonth()"],["td","MT='td';pageMaint();labelTables()"]]) {
  const r=await run(full({ton_dong:[{da:"X",tb:"INV",sn:"1",loi:"l",kn:"k",tt:"Đề nghị sửa chữa"}]}),{log:false,width:390,steps:[[n,c]]});
  console.log(n,"nhãn:",[...r.doc.querySelectorAll("#view table.rsp tbody tr:first-child td")].map(td=>td.dataset.label||"-").join(" | "),"| viewBox:",[...r.doc.querySelectorAll("#view svg.chart2")].map(s=>s.getAttribute("viewBox")).join(", "),"| k3:",!!r.doc.querySelector("#view .kpis.k3"),"| lỗi:",r.errors.filter(e=>!/scrollTo/.test(e)));
}
process.exit(0);
