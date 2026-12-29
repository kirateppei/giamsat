import { run } from "../harness.mjs";
import { full } from "../data_gen.mjs";
for (const [u,n] of [["2027-01-02","2027-01-02T23:59:00+07:00"],["2027-01-02","2027-01-03T00:00:30+07:00"],["2026-12-31 23:00","2027-01-01T00:10:00+07:00"]]) {
  const D=full(); D.board.blocks.chua[0].xl={id:7,who:"Người B",at:"2026-12-30 08:00",note:"đã reset",until:u}; D.board.blocks.chua[0].han="Trong ngày";
  const r=await run(D,{log:false,now:Date.parse(n),width:390,steps:[["b","IV='bang';pageInc()"]]});
  const t=r.pages.b.text; console.log(process.env.TZ,u,"@",n,"->",(t.match(/(⏰|✅ Người B)[^.]*\./)||["?"])[0]);
  r.dom.window.close(); }
process.exit(0);
