import { run } from "./harness.mjs";
import { full } from "./data_gen.mjs";
const H=t=>console.log("\n##### "+t);
const sleep=ms=>new Promise(r=>setTimeout(r,ms));
H("A. Mất mạng lúc mở trang: giữ PIN đã nhớ, báo tiếng Việt");
{ const r=await run(full(),{log:false,fetchFail:true,preStore:"test-pin"}); await sleep(300);
  console.log("err:",r.doc.querySelector("#err").textContent,"| PIN còn:",r.w.localStorage.getItem("hmt_pin:/hmt/")); }
H("B. Sai PIN: xoá PIN đã nhớ");
{ const r=await run(full(),{log:false,encPin:"khac",preStore:"test-pin"}); await sleep(300);
  console.log("err:",r.doc.querySelector("#err").textContent,"| PIN còn:",r.w.localStorage.getItem("hmt_pin:/hmt/")); }
H("C. Đã mở, sau đó tải lỗi 3 giờ: khung báo");
{ const r=await run(full(),{log:false,steps:[["h","pageHome()"]]}); r.w.__fetchFail=true;
  const ref=r.w.__iv.find(x=>x[1]===120000)[0]; ref(); await sleep(50);
  console.log("stale:",r.doc.querySelector("#stale").className,"|",r.doc.querySelector("#stale").textContent,"| side:",r.doc.querySelector("#liveSide").textContent); }
H("D. ts thiếu / sai định dạng");
for (const ts of [undefined,"29/12/2026 10:05","2026-12-29 10:05:00"]) { const r=await run(full({ts}),{log:false,steps:[["h","pageHome()"]]});
  console.log(JSON.stringify(ts),"->",r.doc.querySelector("#stale").textContent||"(không báo)"); }
H("E. Số liệu cũ 3 giờ (ban ngày) và 90 phút (ban đêm)");
{ const old=new Date(Date.now()-180*60000).toISOString(); const r=await run(full({ts:old}),{log:false,steps:[["h","pageHome()"]]}); console.log("ngày:",r.doc.querySelector("#stale").textContent); }
{ const old=new Date(Date.now()-90*60000).toISOString(); const r=await run(full({ts:old,night:1}),{log:false,steps:[["h","pageHome()"]]}); console.log("đêm 90p:",r.doc.querySelector("#stale").textContent||"(không báo)"); }
H("F. Thiếu trường: trang không trắng, PIN giữ");
{ const D=full(); D.stations[0].v=null; delete D.stations[0].rep; const r=await run(D,{log:false,steps:[["h","pageHome()"],["t","location.hash='#tram='+encodeURIComponent('sungrow|1001');safeRoute()"]]});
  console.log("home:",r.pages.h.bad,"| tram:",r.pages.t.text.slice(0,80),"| lỗi:",r.errors.length); }
{ const D=full(); delete D.events; const r=await run(D,{log:false,steps:[["h","safeRoute()"]]}); console.log("không có events:",r.pages.h.text.slice(0,120)); }
H("G. Hash hỏng");
{ const r=await run(full(),{log:false,steps:[["h","location.hash='#tram=%E0%A4%A';safeRoute()"]]}); console.log(r.pages.h.text.slice(0,60),"| lỗi:",r.errors); }
H("H. Mã trạm có dấu nháy đơn: bấm hàng không lỗi");
{ const r=await run(full(),{log:false,steps:[["h","pageHome()"]]}); const tr=[...r.doc.querySelectorAll("#view tbody tr")].find(t=>/SOLIS/.test(t.textContent));
  tr.click(); await sleep(20); console.log("hash:",r.w.location.hash,"| xss:",r.w.__xss,r.w.__xss2,"| lỗi:",r.errors); }
H("I. Kho: mỗi máy 1 nhóm");
{ const D=full({kho:[{sn:"K1",tt:"Sửa xong chưa lắp"},{sn:"K2",tt:"Hỏng không sửa được"},{sn:"K3",tt:"Đã sửa, đã lắp"},{sn:"K4",tt:"Đang bảo hành hãng"},{sn:"K5",tt:"Cho mượn"},{sn:"K6",tt:"Lạ"}]});
  const r=await run(D,{log:false,steps:[["k","MT='kho';pageMaint()"]]});
  console.log([...r.doc.querySelectorAll("#view .card")].map(c=>c.querySelector("h2").textContent.trim()+": "+[...c.querySelectorAll("tbody b")].map(b=>b.textContent).join(","))); }
H("J. Bảng xử lý: đánh dấu đã xử lý hết hạn");
{ const D=full(); const L=Object.values(D.board.blocks).flat(); const x=L.find(Boolean); x.xl={id:5,who:"Người B",at:"2026-12-01 08:00",note:"đã vệ sinh",until:"2026-12-08 08:00"};
  const r=await run(D,{log:false,steps:[["b","IV='bang';pageInc()"]]}); console.log((r.pages.b.text.match(/⏰[^.]*\./)||["(không thấy)"])[0]); }
H("K. Điện thoại 390px: nhãn cột, biểu đồ hẹp, KPI 3 ô");
{ const r=await run(full(),{log:false,width:390,steps:[["p","PS='ngay';pagePerf()"],["t","location.hash='#tram='+encodeURIComponent('sungrow|1001');safeRoute()"],["i","IV='ds';pageInc()"]]});
  console.log("nhãn:",[...r.doc.querySelectorAll("#view table.rsp tbody tr:first-child td")].map(td=>td.dataset.label).join(" | "));
  console.log("viewBox:",[...r.doc.querySelectorAll("#view svg.chart2")].map(s=>s.getAttribute("viewBox")).join(", "), "| kpis k3:", !!r.doc.querySelector("#view .kpis.k3")); }
H("L. Số liệu chưa đổi: không giải mã/vẽ lại");
{ const r=await run(full(),{log:false,steps:[["h","pageHome()"]]}); r.doc.querySelector("#view").setAttribute("data-mark","1");
  const ref=r.w.__iv.find(x=>x[1]===120000)[0]; ref(); await sleep(80); console.log("fetch:",r.w.__fetchCount,"| vẽ lại:",!r.doc.querySelector("#view").firstElementChild?.dataset?.mark && r.doc.querySelector("#view").getAttribute("data-mark")!=="1"?"có":"không"); }
process.exit(0);
