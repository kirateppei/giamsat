import { run } from "../harness.mjs";
import { full } from "../data_gen.mjs";
for (const now of ["2027-01-07T00:30:00+07:00","2027-01-07T23:50:00+07:00"]) {
  const D=full({ts:now.replace(/T.*/, "T00:20:00+07:00"),bao_tri:[{n:"X",c:"C",w:2,std:[52,52],lw:"31/12/2026"},{n:"Y",c:"C",w:1,std:[52,52],lw:"2026-12-31"},{n:"Z",c:"C",w:1,std:[52,52],lw:"31/02/2026"},{n:"W",c:"C",w:1,std:[52,52],lw:"abc"}]});
  D.truc={tuan:[{thu:"T4",d:"06/01",truc:"An"},{thu:"T5",d:"07/01/2027",truc:"Bình"}],thang:[],le:[]};
  const r=await run(D,{log:false,now:Date.parse(now),steps:[["bt","MT='bt';pageMaint()"]]});
  const t=r.doc.querySelector("#view").textContent; console.log(process.env.TZ,now,"|",(t.match(/[XYZW] — [^,]+/g)||[]).join(" ; "));
  r.w.eval("pageDuty()"); console.log("   trực:",r.doc.querySelector("#view .kpi").textContent.replace(/\s+/g," ").slice(0,40));
}
process.exit(0);
