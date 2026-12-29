import { run } from "./harness.mjs";
import { full } from "./data_gen.mjs";
const H = (s)=>console.log("\n##### "+s);
const sleep=ms=>new Promise(r=>setTimeout(r,ms));
const live = r => r.doc.querySelector("#liveSide").textContent.trim();
const banner = r => (r.doc.querySelector("#view .demo")?.textContent||"(không có cảnh báo cũ)").slice(0,90);

H("1. Sai PIN"); { const r=await run(full(),{pin:"a",encPin:"b",log:false}); console.log("err:",r.err); }
H("2. PIN nhớ sẵn + lỗi mạng lúc mở -> PIN có bị xoá?"); { const r=await run(full(),{fetchFail:true,log:false,preStore:"test-pin"}); console.log("err:",r.err,"| PIN còn trong localStorage:",r.w.localStorage.getItem("hmt_pin:/hmt/")!==null); }
H("3. Dữ liệu cũ 90 phút"); { const D=full({ts:new Date(Date.now()-90*60000).toISOString()}); const r=await run(D,{log:false,steps:[["home","pageHome()"]]}); console.log(live(r),"|",banner(r)); }
H("4. ts thiếu / sai định dạng"); for (const ts of [undefined,"", "10:05 29/12", "29/12/2026 10:05", 1767000000]) { const D=full({ts}); const r=await run(D,{log:false,steps:[["home","pageHome()"]]}); console.log(JSON.stringify(ts),"->",live(r),"|",banner(r)); }
H("5. ts không có múi giờ, xem từ máy ở múi giờ khác (TZ="+process.env.TZ+")"); { const vn=new Date(Date.now()+7*3600e3-5*60e3).toISOString().slice(0,19); const r=await run(full({ts:vn}),{log:false,steps:[["home","pageHome()"]]}); console.log("ts=",vn,"->",live(r)); const r2=await run(full({ts:vn.replace("T"," ")}),{log:false,steps:[["home","pageHome()"]]}); console.log("ts có dấu cách ->",live(r2)); }
H("6. Tự cập nhật thất bại sau khi mở: banner có hiện không?"); { const D=full(); const r=await run(D,{log:false,steps:[["home","pageHome()"]]}); 
  r.w.__fetchFail=true; const iv=r.w.__iv.find(x=>x[1]===120000); 
  // giả lập 3 giờ trôi qua
  const RD=r.w.Date; const base=RD.now(); r.w.Date.now=()=>base+3*3600e3; await iv[0](); await sleep(20); console.log("sau 3 giờ, tải lỗi ->",live(r),"|",banner(r));
  r.w.__fetchFail=false; r.w.eval("document.querySelector('#view').insertAdjacentHTML('beforeend','<div class=\"ichips all\"></div>')"); const n=r.w.__fetchCount; await iv[0](); console.log("khi đang mở rộng chip: số lần fetch tăng thêm =", r.w.__fetchCount-n); }
H("7. Bộ dữ liệu rỗng"); { const D={ts:new Date().toISOString(),stations:[],events:[]}; await run(D); }
H("8. Thiếu trường từng chỗ (mỗi dòng 1 ca)"); 
for (const [name,mut,step] of [
  ["station.v=null", D=>{D.stations[0].v=null}, "pageHome()"],
  ["station.n=null", D=>{D.stations[0].n=null}, "pageHome()"],
  ["station.rep thiếu", D=>{delete D.stations[0].rep}, "pageStation(D.stations[0])"],
  ["station.run thiếu", D=>{delete D.stations[0].run}, "pageStation(D.stations[0])"],
  ["station.st='fault'", D=>{D.stations[0].st="fault"}, "pageHome()"],
  ["events thiếu", D=>{delete D.events}, "pageHome()"],
  ["board.han thiếu ở 1 việc", D=>{delete D.board.blocks.moi_ps[0].han}, "IV='bang';pageInc()"],
  ["board.blocks.moi=null", D=>{D.board.blocks.moi=null}, "IV='bang';pageInc()"],
  ["luot_doc.thieu thiếu", D=>{delete D.board.luot_doc[0].thieu}, "IV='bang';pageInc()"],
  ["board.luc là số epoch", D=>{D.board.luc=1767000000}, "IV='bang';pageInc()"],
  ["uu_tien.han thiếu", D=>{delete D.board.uu_tien[0].han}, "IV='ut';pageInc()"],
  ["ton_dong.da thiếu", D=>{delete D.ton_dong[0].da}, "MT='td';pageMaint()"],
  ["bao_tri.n thiếu", D=>{delete D.bao_tri[0].n}, "MT='bt';pageMaint()"],
  ["nghiem_thu.truoc.kw là chuỗi", D=>{D.nghiem_thu[0].truoc.kw="10.2"}, "IV='nt';pageInc()"],
  ["kwp chuỗi '50,5'", D=>{D.stations[0].kwp="50,5"}, "pageHome()"],
  ["D.kwp thiếu", D=>{delete D.kwp}, "pageHome()"],
  ["truc.tuan thiếu", D=>{D.truc={}}, "pageDuty()"],
]) { const D=full(); mut(D); const r=await run(D,{log:false,steps:[["x",step]]}); const p=r.pages.x; console.log(name.padEnd(32), r.errors.length? "LỖI: "+r.errors.join(" | ").slice(0,140) : (p.bad.length?"⚠ "+p.bad.join(","):"ok")); }
H("9. Lỗi khi vẽ ngay lúc mở khoá -> PIN đã nhớ có bị xoá + màn hình?"); { const D=full(); D.stations[0].v=null; const r=await run(D,{log:false,steps:[],preStore:"test-pin"}); console.log("err:",JSON.stringify(r.err),"| lock ẩn:",r.doc.querySelector("#lock").classList.contains("hidden"),"| view rỗng:",!r.doc.querySelector("#view").innerHTML.trim(),"| PIN còn:",r.w.localStorage.getItem("hmt_pin:/hmt/")!==null); }
H("10. Lọc công ty có 2 dấu cách"); { const r=await run(full(),{log:false,steps:[["h","pageHome()"]]}); const sel=r.doc.querySelector("#view .tools select"); const o=[...sel.options].find(o=>/Alpha/.test(o.textContent)); console.log("option.value=",JSON.stringify(o.value)); sel.value=o.value; sel.dispatchEvent(new r.w.Event("change")); console.log("số trạm sau lọc:", r.doc.querySelectorAll("#view table.stt tbody tr").length, "(dữ liệu có 1 trạm 'Công ty  Alpha')"); }
H("11. Hash hỏng"); { const r=await run(full(),{log:false,steps:[]}); r.w.location.hash="#tram=%E0%A4%A"; await sleep(30); console.log(r.errors.slice(-1)); }
H("12. key có dấu nháy ' -> bấm dòng"); { const r=await run(full(),{log:false,steps:[["h","pageHome()"]]}); const tr=[...r.doc.querySelectorAll("#view table.stt tbody tr")].find(t=>/onerror/.test(t.textContent)); console.log("onclick=",tr.getAttribute("onclick")); const n=r.errors.length; tr.click(); await sleep(20); console.log("lỗi khi bấm:",r.errors.slice(n)); }
H("13. Đổi năm: xem lúc 00:30 01/01/2027 (dữ liệu còn của 31/12/2026)"); { const t=Date.parse("2027-01-01T00:30:00+07:00"); const D=full({ts:"2026-12-31T23:55:00+07:00",month:150000,kwp:210}); const r=await run(D,{log:false,now:t,steps:[["thang","pageMonth()"],["hs","pagePerf()"],["bt","MT='bt';pageMaint()"]]});
  console.log("thang:", r.pages.thang.text.match(/Sản lượng năm \d+/)?.[0], "| hs:", r.pages.hs.text.match(/kWh\/kWp tháng \(TB \/ ngày\)[\d,]+\d+ ngày/)?.[0], "| bt:", r.pages.bt.text.match(/năm \d+/)?.[0]); }
H("14. Điện thoại (rộng 400): bảng xử lý"); { const r=await run(full(),{log:false,width:400,steps:[["b","IV='bang';pageInc()"]]}); console.log([...r.doc.querySelectorAll("#view details.bx-blk")].map(d=>d.querySelector("summary").textContent+(d.open?" [mở]":""))); }
H("15. Bảng xử lý chế độ sửa (edit:true) trên trang tĩnh: không có post()/toast()"); { const r=await run(full(),{log:false,steps:[["b","IV='bang';pageInc()"]]});
  r.w.eval("document.querySelector('#view').innerHTML=boardHtml(D.board,{edit:true})"); const n=r.errors.length;
  const btn=[...r.doc.querySelectorAll("#view .bx-ed")].find(b=>/Đã xử lý/.test(b.textContent)); btn.click(); r.doc.querySelector("#bxNote").value="test"; r.doc.querySelector("#view .btn.pri").click(); await sleep(30);
  console.log("lỗi:",r.errors.slice(n), "| nút Lưu bị khoá:", r.doc.querySelector("#view .btn.pri")?.disabled); }
process.exit(0);
