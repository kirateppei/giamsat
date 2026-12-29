import { run } from "./harness.mjs";
import { full } from "./data_gen.mjs";
const sleep=ms=>new Promise(r=>setTimeout(r,ms));
{ const D=full({ts:"2027-01-02T23:55:00+07:00"}); const x=Object.values(D.board.blocks).flat().find(Boolean); x.xl={id:1,who:"Người B",at:"2026-12-30 08:00",note:"đã sửa",until:"2027-01-02"};
  const r=await run(D,{log:false,now:Date.parse("2027-01-02T23:59:00+07:00"),steps:[["b","IV='bang';location.hash='#suco';pageInc()"]]});
  console.log("LAST_DAY", r.w.eval("LAST_DAY"), "today", r.w.eval("vnParts(new Date()).d"));
  r.w.eval(`(()=>{const B=Date;window.Date=class extends B{constructor(...a){super(...(a.length?a:[B.now()+360000]))}static now(){return B.now()+360000}}})()`);
  console.log("after: today", r.w.eval("vnParts(new Date()).d"), "het", r.w.eval("bxXlHet(BX.blocks.chua?BX.blocks.chua[0]:null)"));
  r.w.__iv.find(x=>x[1]===60000)[0](); await sleep(30);
  console.log("LAST_DAY", r.w.eval("LAST_DAY"),"PENDING",r.w.eval("PENDING"),"⏰:",/⏰/.test(r.doc.querySelector("#view").textContent), r.errors);
  console.log("blocks with x:", r.w.eval("JSON.stringify(Object.entries(BX.blocks).map(([k,l])=>[k,(l||[]).map(y=>!!y.xl)]))"));
}
{ const D=full({bao_tri:[{n:"X",c:"Cty",w:2,std:[4,6],lw:"01/10/2026",g:1}]}); const r=await run(D,{log:false,now:Date.parse("2027-01-07T12:05:00+07:00"),steps:[["bt","MT='bt';pageMaint()"]]});
  console.log((r.doc.querySelector("#view").textContent.match(/\d+ ngày chưa rửa/)||["(không thấy)"])[0]); }
process.exit(0);
