import { run } from "../harness.mjs";
import { full } from "../data_gen.mjs";
const H=t=>console.log("\n##### "+t), sleep=ms=>new Promise(r=>setTimeout(r,ms));
H("E. period() theo month_label");
{ const r=await run(full({ts:"2027-01-01T06:10:00+07:00"}),{log:false,now:Date.parse("2027-01-01T06:15:00+07:00"),steps:[]});
  for(const ml of ["12/2026","Tháng 12/2026","T12/2026","12 / 2026","2026-12","12-2026","01/2027","1/2027","13/2026","0/2026","11/2026","12/2025","31/12/2026","", null, 12, "Tháng 2/2026 (đến 28/02/2026)"]){
    r.w.eval(`D.month_label=${JSON.stringify(ml)}`); console.log(JSON.stringify(ml).padEnd(28),JSON.stringify(r.w.eval("period()")));}
  r.w.eval('D.month_label="12/2026"'); r.w.eval("location.hash='#hieusuat';PS='thang';pagePerf()"); 
  r.w.eval("pageMonth()"); console.log("yearCard tiêu đề:",(r.doc.querySelector("#view").textContent.match(/Sản lượng năm \d+/)||[])[0]);
}
H("F. chartW / resize");
{ const r=await run(full(),{log:false,width:390,vw:0,steps:[["t","location.hash='#tram='+encodeURIComponent('sungrow|1001')"]]}); await sleep(30);
  console.log("vw=0 → chartW",r.w.eval("chartW()"),"svg viewBox:",r.doc.querySelector("#view svg.chart2")?.getAttribute("viewBox"));
  r.w.__vw=358; let n=0; new r.w.MutationObserver(()=>n++).observe(r.doc.querySelector("#view"),{childList:true});
  r.w.dispatchEvent(new r.w.Event("resize")); await sleep(300); console.log("vw 0→358 vẽ lại:",n,"chartW",r.w.eval("chartW()"),"LAST_W",r.w.eval("LAST_W"));
  r.w.__vw=380; n=0; r.w.dispatchEvent(new r.w.Event("resize")); await sleep(300); console.log("358→380 (6%) vẽ lại:",n);
  r.w.__vw=800; r.w.innerWidth=844; n=0; r.w.dispatchEvent(new r.w.Event("resize")); await sleep(300); console.log("xoay ngang vẽ lại:",n,"viewBox",r.doc.querySelector("#view svg.chart2")?.getAttribute("viewBox"));
  r.w.__vw=100; r.w.innerWidth=144; r.w.eval("safeRoute()"); console.log("vw=100 chartW",r.w.eval("chartW()"));
}
H("G. liveSide viết lại mỗi phút?");
for (const may of ["PC-HMT","Máy VP & kho","Máy 'A'"]) { const r=await run(full({may}),{log:false,steps:[["h","pageHome()"]]}); await sleep(20);
  let n=0; new r.w.MutationObserver(()=>n++).observe(r.doc.querySelector("#liveSide"),{childList:true,subtree:true,characterData:true});
  for(let i=0;i<5;i++) r.w.eval("updStale()"); await sleep(10); console.log(JSON.stringify(may),"→ số lần ghi lại sau 5 lần updStale:",n); }
H("D. Qua ngày khi danh sách lỗi đang mở rộng + NEXT");
{ const r=await run(full(),{log:false,now:Date.parse("2026-12-29T23:58:00+07:00"),steps:[["h","location.hash='';pageHome()"]]}); await sleep(20);
  r.doc.querySelector("#view .ichip.more:not(.less)").click();
  const off=5*60000; r.w.eval(`(()=>{const B=Date;window.Date=class extends B{constructor(...a){super(...(a.length?a:[B.now()+${off}]))}static now(){return B.now()+${off}}}})()`);
  let err=null; try{ r.w.eval("updStale()"); }catch(e){err=e.message}
  console.log("lỗi:",err,"| PENDING:",r.w.eval("PENDING"),"LAST_DAY:",r.w.eval("LAST_DAY"),"| còn mở rộng:",!!r.doc.querySelector(".ichips.all"));
  r.doc.querySelector(".ichip.less").click(); await sleep(20); console.log("Thu gọn → PENDING:",r.w.eval("PENDING"),"| errors:",r.errors.filter(e=>!/scrollTo/.test(e)));
}
process.exit(0);
