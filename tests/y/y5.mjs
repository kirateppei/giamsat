import { run } from "../harness.mjs";
import { full } from "../data_gen.mjs";
const sleep=ms=>new Promise(r=>setTimeout(r,ms));
const D=full({ts:"2027-01-02T23:55:00+07:00",night:1}); D.board.blocks.chua[0].xl={id:7,who:"Người B",at:"2026-12-30 08:00",note:"đã reset",until:"2027-01-02"};
const r=await run(D,{log:false,now:Date.parse("2027-01-02T23:59:00+07:00"),steps:[["b","IV='bang';pageInc()"]]});
const g=()=>(r.doc.querySelector("#view").textContent.match(/(⏰|✅ Người B)[^.]*\./)||["?"])[0];
console.log("23:59 02/01:", g());
const n0=r.w.Date.now(); r.w.Date.now=()=>n0+5*60000; // 00:04 03/01, data chưa đổi
const ref=r.w.__iv.find(x=>x[1]===120000)[0]; ref(); await sleep(100); r.w.__iv.find(x=>x[1]===60000)[0]();
console.log("00:04 03/01 sau refresh (số liệu chưa đổi), fetch=",r.w.__fetchCount,":", g(), "| bxXlHet now=", r.w.bxXlHet(D.board.blocks.chua[0]));
process.exit(0);
