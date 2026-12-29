import { run } from "./harness.mjs";
import { full } from "./data_gen.mjs";
const H=t=>console.log("\n##### "+t), sleep=ms=>new Promise(r=>setTimeout(r,ms));
H("1. Qua ngày khi số liệu không đổi: vẽ lại, hạn theo dõi hiện lại");
{ const D=full({ts:"2027-01-02T23:55:00+07:00"}); const x=Object.values(D.board.blocks).flat().find(Boolean); x.xl={id:1,who:"Người B",at:"2026-12-30 08:00",note:"đã sửa",until:"2027-01-02"};
  const r=await run(D,{log:false,now:Date.parse("2027-01-02T23:59:00+07:00"),steps:[["b","IV='bang';pageInc()"]]});
  const before=/✅/.test(r.doc.querySelector("#view").textContent);
  const RD=r.w.Date, off=6*60000; r.w.eval(`(()=>{const B=Date;const o=${off};window.Date=class extends B{constructor(...a){super(...(a.length?a:[B.now()+o]))}static now(){return B.now()+o}}})()`);
  r.w.__iv.find(x=>x[1]===60000)[0](); await sleep(30);
  console.log("trước 0h ✅:",before,"| sau 0h ⏰:",/⏰/.test(r.doc.querySelector("#view").textContent),"| lỗi:",r.errors.filter(e=>!/scrollTo/.test(e))); }
H("2. Điện thoại 390: bảng Inverter, Danh sách sự cố, Hiệu suất");
for (const [n,c] of [["tram","location.hash='#tram='+encodeURIComponent('sungrow|1001');safeRoute()"],["ds","IV='ds';IT='cho';pageInc()"],["hs","PS='ngay';pagePerf()"]]) {
  const r=await run(full(),{log:false,width:390,steps:[[n,c]]});
  const t=[...r.doc.querySelectorAll("#view table")].map(t=>t.className).join(",");
  const lab=[...r.doc.querySelectorAll("#view table.rsp tbody tr:first-child td")].map(td=>(td.className?td.className+":":"")+(td.dataset.label||"-")).join(" | ");
  console.log(n,"| bảng:",t,"|",lab.slice(0,260)); if(n==="hs")console.log("   tên có số:",r.doc.querySelector("#view td.nm b").innerHTML.slice(0,60));
}
H("3. Menu dưới có số sự cố");
{ const r=await run(full(),{log:false,width:390,steps:[["h","pageHome()"]]}); console.log("bnav cnt:",r.doc.querySelector("#bnav .cnt")?.textContent,"| nav cnt:",r.doc.querySelector("#nav .cnt")?.textContent); }
H("4. TB 7 ngày = 0 / chuỗi rỗng");
{ const D=full(); D.stations[0].a7=0; D.stations[1].a7=""; const r=await run(D,{log:false,steps:[["hs","PS='ngay';pagePerf()"]]});
  console.log([...r.doc.querySelectorAll("#view table.rsp tbody tr")].map(tr=>tr.children[1].textContent.slice(0,12)+"="+tr.children[3].textContent).join(" ; ")); }
H("5. Mất mạng lúc mở: tự thử lại; online");
{ const r=await run(full(),{log:false,fetchFail:true,preStore:"test-pin"}); await sleep(200); const e1=r.doc.querySelector("#err").textContent;
  r.w.__fetchFail=false; const f0=r.w.__fetchCount; r.w.dispatchEvent(new r.w.Event("online")); await sleep(400);
  console.log("err:",e1,"| sau online mở được:",!r.doc.querySelector("#app").classList.contains("hidden"),"| fetch thêm:",r.w.__fetchCount-f0); }
{ const r=await run(full(),{log:false,fetchFail:true,preStore:"test-pin"}); await sleep(200); console.log("hẹn thử lại:", /30 giây/.test(r.doc.querySelector("#err").textContent)); }
H("6. Ngày chưa rửa theo lịch VN");
{ const D=full({bao_tri:[{n:"X",c:"Cty",w:2,std:[4,6],lw:"31/12/2026",g:1}]}); const r=await run(D,{log:false,now:Date.parse("2027-01-07T12:05:00+07:00"),steps:[["bt","MT='bt';pageMaint()"]]});
  console.log((r.doc.querySelector("#view").textContent.match(/\d+ ngày chưa rửa/)||["(không thấy)"])[0]); }
H("7. Trực hôm nay theo ngày VN");
{ const D=full(); D.truc={tuan:[{thu:"T5",d:"31/12",truc:"An"},{thu:"T6",d:"01/01",truc:"Bình"}],thang:[],le:[]}; const r=await run(D,{log:false,now:Date.parse("2027-01-01T00:30:00+07:00"),steps:[["t","pageDuty()"]]});
  console.log((r.doc.querySelector("#view .kpi").textContent).replace(/\s+/g," ").slice(0,80)); }
process.exit(0);
