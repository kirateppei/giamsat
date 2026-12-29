import { run } from "../harness.mjs";
import { full } from "../data_gen.mjs";
const H=t=>console.log("\n##### "+t), sleep=ms=>new Promise(r=>setTimeout(r,ms));
H("F. chartW / resize (clientWidth giả)");
{ const r=await run(full(),{log:false,width:390,vw:1,steps:[["t","location.hash='#tram='+encodeURIComponent('sungrow|1001')"]]}); await sleep(30);
  const vb=()=>r.doc.querySelector("#view svg.chart2")?.getAttribute("viewBox");
  console.log("vw=1 → chartW",r.w.eval("chartW()"),vb());
  let n=0; const mo=new r.w.MutationObserver(m=>n+=m.length); mo.observe(r.doc.querySelector("#view"),{childList:true});
  const rs=async(vw,iw)=>{r.w.__vw=vw; if(iw)r.w.innerWidth=iw; n=0; r.w.dispatchEvent(new r.w.Event("resize")); await sleep(300); return n;};
  console.log("1→358:",await rs(358),vb()); console.log("358→380:",await rs(380),vb()); console.log("380→800, innerWidth 844:",await rs(800,844),vb());
  console.log("800→1400 (desktop):",await rs(1400,1440),vb(),"chartW",r.w.eval("chartW()"));
  // mở rộng danh sách lỗi ở trang chủ rồi xoay
  r.w.eval("location.hash='';pageHome()"); await sleep(20); r.doc.querySelector("#view .ichip.more:not(.less)").click();
  console.log("xoay khi đang mở rộng: vẽ lại",await rs(358,390),"| PENDING",r.w.eval("PENDING"));
}
H("G. liveSide ghi lại mỗi lần updStale?");
for (const may of ["PC-HMT","Máy VP & kho","Máy 'A'",'Máy "B"']) { const r=await run(full({may}),{log:false,steps:[["h","pageHome()"]]}); await sleep(20);
  const mo=new r.w.MutationObserver(()=>{}); mo.observe(r.doc.querySelector("#liveSide"),{childList:true,subtree:true,characterData:true});
  for(let i=0;i<5;i++) r.w.eval("updStale()"); console.log(JSON.stringify(may),"→ bản ghi thay đổi sau 5 lần:",mo.takeRecords().length); }
process.exit(0);
