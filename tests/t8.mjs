import { run } from "./harness.mjs";
import { full } from "./data_gen.mjs";
import { encrypt } from "./enc.mjs";
const H=t=>console.log("\n##### "+t);
const sleep=ms=>new Promise(r=>setTimeout(r,ms));
const stale=r=>r.doc.querySelector("#stale").textContent||"(không báo)";
const refresh=async r=>{ await r.w.eval("refresh()"); await sleep(30); };

H("1. TZ="+process.env.TZ+": ts KHÔNG có múi giờ (giờ VN) / có +07:00");
{ const vn=new Date(Date.now()+7*3600e3-5*60e3).toISOString().slice(0,19);
  for (const ts of [vn, vn.replace("T"," "), vn+"+07:00"]) { const r=await run(full({ts}),{log:false,steps:[["h","pageHome()"]]});
    console.log(JSON.stringify(ts),"-> age",r.w.eval("ageMin()"),"| stale:",stale(r).slice(0,70)); } }
{ // giao thừa: 23:50 31/12 giờ VN, viết không múi giờ
  const t=Date.parse("2026-12-31T23:55:00+07:00");
  for (const ts of ["2026-12-31T23:50:00","2026-12-31T23:50:00+07:00"]) { const r=await run(full({ts}),{log:false,now:t,steps:[["m","pageMonth()"]]});
    console.log(ts,"-> dataDay",JSON.stringify(r.w.eval("dataDay()")),"|",r.pages.m.text.match(/Sản lượng năm \d+/)?.[0]); } }

H("2. PIN đổi trên máy chủ khi trang đang mở (refresh)");
{ const D=full(); const r=await run(D,{log:false,preStore:"test-pin",steps:[["h","pageHome()"]]});
  r.w.__enc=await encrypt(full({luc:"MỚI"}),"pin-moi",1000);
  await refresh(r); console.log("lần 1 stale:",stale(r),"| D.luc:",r.w.eval("D.luc"),"| PIN nhớ:",r.w.localStorage.getItem("hmt_pin:/hmt/"));
  await refresh(r); console.log("lần 2 LOAD_ERR:",r.w.eval("LOAD_ERR").slice(0,40));
  // máy chủ trở lại PIN cũ
  r.w.__enc=await encrypt(full({luc:"LẠI CŨ"}),"test-pin",1000); await refresh(r); console.log("PIN cũ trở lại:",stale(r),"| D.luc:",r.w.eval("D.luc"));
  // tải lại trang với PIN đã nhớ nhưng dữ liệu dùng PIN mới
  const r2=await run(full(),{log:false,preStore:"test-pin",encPin:"pin-moi"}); await sleep(200);
  console.log("mở lại: err=",r2.doc.querySelector("#err").textContent,"| PIN nhớ:",r2.w.localStorage.getItem("hmt_pin:/hmt/")); }

H("3. Có số liệu mới khi đang mở chip (PENDING)");
{ const r=await run(full(),{log:false,steps:[["h","pageHome()"]]});
  r.w.eval("document.querySelector('#view').insertAdjacentHTML('beforeend','<div class=\"ichips all\" id=zz></div>')");
  r.w.__enc=await encrypt(full({luc:"11:11 29/12",ten_cong_ty:"MỚI"}),"test-pin",1000);
  await refresh(r); console.log("đang mở chip: tiêu đề vẽ:",r.doc.querySelector("#view h1")?.textContent,"| D mới:",r.w.eval("D.ten_cong_ty"),"| PENDING:",r.w.eval("PENDING"));
  r.doc.querySelector("#zz").classList.remove("all");
  await refresh(r); console.log("đóng chip, lượt sau (iv không đổi):",r.doc.querySelector("#view h1")?.textContent,"| PENDING:",r.w.eval("PENDING")); }

H("4. Lỗi tải rồi có lại mạng nhưng số liệu chưa đổi: banner lỗi có tắt?");
{ const r=await run(full(),{log:false,steps:[["h","pageHome()"]]}); r.w.__fetchFail=true; await refresh(r); console.log("lỗi:",stale(r).slice(0,50));
  r.w.__fetchFail=false; await refresh(r); console.log("có mạng lại:",stale(r)); }

H("5. visibilitychange: tải ngay khi quay lại app");
{ const r=await run(full(),{log:false,steps:[["h","pageHome()"]]}); const n=r.w.__fetchCount;
  r.w.eval("LAST_OK=Date.now()-120000"); r.doc.dispatchEvent(new r.w.Event("visibilitychange")); await sleep(50);
  console.log("fetch thêm:",r.w.__fetchCount-n); }

H("6. Hàm esc kiểu cũ trên máy văn phòng (s.replace, không String()) với bang_xu_ly.js");
{ const r=await run(full(),{log:false,steps:[["h","pageHome()"]]});
  for (const [nm,src] of [["esc String(s??'')", "s=>String(s??'').replace(/[&<>\"']/g,c=>'&#'+c.charCodeAt(0)+';')"],["esc s.replace", "s=>s.replace(/[&<>\"']/g,c=>'&#'+c.charCodeAt(0)+';')"],["esc String(s)","s=>String(s).replace(/[&<>\"']/g,c=>'&#'+c.charCodeAt(0)+';')"]]) {
    try { const out=r.w.eval(`(()=>{const esc0=esc; esc=${src}; try{ return boardHtml(D.board,{edit:true}).length + acceptanceHtml(D.nghiem_thu).length + priorityHtml(D.board).length } finally { esc=esc0 } })()`); console.log(nm,"-> ok",out); }
    catch(e){ console.log(nm,"-> LỖI",e.message); } } }

H("7. Đã xử lý: until chỉ có ngày / có múi giờ / chưa hết hạn");
for (const until of ["2026-12-08","2026-12-08 08:00","2099-01-01 08:00","2026-12-08T08:00:00+07:00",""]) {
  const D=full(); D.board.blocks.chua[0].xl={id:"7",who:"Người B",at:"2026-12-01 08:00",note:"n",until};
  const r=await run(D,{log:false,steps:[["b","IV='bang';pageInc()"]]});
  const t=r.pages.b.text; console.log(JSON.stringify(until),"->",/⏰/.test(t)?"HẾT HẠN (hiện lại việc)":/✅ Người B/.test(t)?"đang theo dõi":"?"); }

H("8. Điện thoại 390: nhãn cột bảng trạm Tổng quan và Lịch trực");
{ const r=await run(full(),{log:false,width:390,steps:[["h","pageHome()"]]}); await sleep(10);
  console.log("home:",[...r.doc.querySelectorAll("#view table.stt tbody tr:first-child td")].map(td=>(td.className||"")+"="+(td.dataset.label||"-")).join(" | ")); }

H("9. stUrl ký tự đặc biệt khứ hồi");
{ const r=await run(full(),{log:false,steps:[["h","pageHome()"]]});
  for (const k of ["a'b","x(1)","q\"z","p&q","sp ace","đ|1","100%"]) { const u=r.w.eval(`stUrl(${JSON.stringify(k)})`); const back=decodeURIComponent(u.slice(6)); console.log(JSON.stringify(k),"->",u, back===k?"✓":"✗"); } }

H("10. Kho: các chuỗi trạng thái mơ hồ");
{ const tts=["Sửa xong, đã lắp lại","Đã lắp sơ cua (máy mượn)","Bảo hành xong, để kho","Hỏng không sửa được","Chưa sửa","Trả về kho sau khi mượn","Đã sửa, đã lắp"];
  const r=await run(full({kho:tts.map((tt,i)=>({sn:"K"+i,tt}))}),{log:false,steps:[["k","MT='kho';pageMaint()"]]});
  for (const c of r.doc.querySelectorAll("#view .card")) console.log(" ",c.querySelector("h2").firstChild.textContent.trim(),":",[...c.querySelectorAll("tbody tr")].map(tr=>tr.children[5].textContent).join(" / ")); }

H("11. ts epoch giây / mili giây");
for (const ts of [Math.floor(Date.now()/1000)-300, Date.now()-300000]) { const r=await run(full({ts}),{log:false,steps:[["h","pageHome()"]]}); console.log(ts,"->",stale(r).slice(0,70)); }

H("12. data.json giải mã ra null / mảng");
for (const v of [null, []]) { const r=await run(v,{log:false,steps:[]}); await sleep(50); console.log(JSON.stringify(v),"-> app hiện:",!r.doc.querySelector("#app").classList.contains("hidden"),"| view:",JSON.stringify(r.doc.querySelector("#view").textContent.slice(0,60)),"| lỗi:",r.errors.filter(e=>!/scrollTo/.test(e)).slice(0,2)); }

H("13. Trạm st lạ: hiển thị và đếm inverter");
{ const D=full(); D.stations=[{key:"a|1",n:"X",v:"x",st:"fault",kwp:10,run:0,exp:5,is:[]},{key:"a|2",n:"Y",v:"x",st:"nodata",kwp:10,run:0,exp:5}]; D.events=[];
  const r=await run(D,{log:false,steps:[["h","pageHome()"]]}); console.log(r.pages.h.text.match(/Inverter hoạt động[^ ]+ \d+ không hoạt động/)?.[0],"| tag:",[...r.doc.querySelectorAll("#view table.stt tbody tr")].map(t=>t.children[1].textContent).join(","),"| pills:",r.pages.h.text.match(/Tất cả \d+.*?Chưa có số liệu \d+/)?.[0]); }
process.exit(0);
