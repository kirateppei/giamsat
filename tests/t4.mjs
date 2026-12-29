import { run } from "./harness.mjs";
import { full } from "./data_gen.mjs";
const H = (s)=>console.log("\n##### "+s+" (TZ="+process.env.TZ+")");
const live = r => r.doc.querySelector("#liveSide").textContent.trim();
if (process.env.TZ==="Asia/Ho_Chi_Minh") {
H("13. Đổi năm 00:30 01/01/2027, dữ liệu 23:55 31/12/2026, month=150000 kWh"); { const t=Date.parse("2027-01-01T00:30:00+07:00"); const D=full({ts:"2026-12-31T23:55:00+07:00",month:150000,kwp:210,night:1}); const r=await run(D,{log:false,now:t,steps:[["thang","pageMonth()"],["hs","pagePerf()"],["bt","MT='bt';pageMaint()"]]});
  console.log("thang:", r.pages.thang.text.match(/Sản lượng năm \d+[^C]*cộng dồn [\d.,]+ MWh/)?.[0], "| hs:", r.pages.hs.text.match(/kWh\/kWp tháng \(TB \/ ngày\)[\d,.]+?\d+ ngày/)?.[0], "| bt:", r.pages.bt.text.match(/năm \d+/)?.[0], "| stale?", live(r));
  const svg=r.doc.querySelector("#view .card svg.chart2"); }
H("16. iter=200000 như data.json thật"); { const t0=Date.now(); const r=await run(full(),{iter:200000,log:false,steps:[["h","pageHome()"]]}); console.log("mở được:", !r.doc.querySelector("#app.hidden"), Date.now()-t0,"ms"); }
H("17. Chỉ có cảnh báo (w), không có sự cố"); { const D=full({events:[{key:"huawei|2002",s:"B",k:"Điện áp PV thấp",w:1,t:"06:00",min:30,l:5}]}); const r=await run(D,{log:false,steps:[["h","pageHome()"]]}); console.log(r.pages.h.text.match(/Sự cố đang mở\d+đang mất ~[\d,]+ kW/)?.[0],"| dải:",r.doc.querySelector("#view .incbox").textContent, "| nav cnt:", (r.doc.querySelector("#nav .cnt")||{textContent:"(ẩn)"}).textContent); }
H("18. Ban đêm dem=1: thiệt hại kWh trang chủ vs trang Sự cố"); { const D=full({dem:1}); const r=await run(D,{log:false,steps:[["h","pageHome()"],["s","IV='ds';IT='cho';pageInc()"]]}); console.log("home:",r.pages.h.text.match(/mất hôm nay ~[\d.,]+ kWh/)?.[0],"| suco:",r.pages.s.text.match(/Điện năng mất hôm nay[\d.,]+ kWh/)?.[0]); }
H("19. Phiên bản app dạng chuỗi"); for (const [dt,moi] of [["1.9","1.10"],["1.10","1.9"],["2.0.10","2.0.9"]]) { const D=full(); D.he_thong.dt=dt; D.he_thong.moi=moi; const r=await run(D,{log:false,steps:[["t","pageDuty()"]]}); console.log(dt,"vs mới",moi,"->",r.pages.t.text.match(/Phiên bản điện thoại[^L]*?(đã mới nhất|có bản mới [\d.]+)/)?.[1]); }
H("20. Trạm 'ok' với o=0 nhưng có lỗi đỏ (is.lv=bad) và có sự cố mở trong events"); { const D=full(); D.events.push({key:"huawei|2002",s:"Trạm B có lỗi đỏ",k:"Mất chuỗi",t:"09:00",min:60,l:3}); const r=await run(D,{log:false,steps:[["h","pageHome()"]]}); const tr=[...r.doc.querySelectorAll("#view table.stt tbody tr")].find(t=>/lỗi đỏ/.test(t.textContent)); console.log("trạng thái hiển thị:",tr.children[1].textContent,"| chip:",tr.children[2].textContent); }
H("21. inverter ch số dạng chuỗi"); { const r=await run(full(),{log:false,steps:[["t","pageStation(D.stations[0])"]]}); console.log([...r.doc.querySelectorAll("#view tbody tr")].map(tr=>tr.children[4].textContent+(tr.children[4].getAttribute("style")?" (ĐỎ)":""))); }
H("22. Inverter nhiệt độ 0°C / null"); { const D=full(); D.stations[0].inv[0].t=0; const r=await run(D,{log:false,steps:[["t","pageStation(D.stations[0])"]]}); console.log(r.doc.querySelectorAll("#view tbody tr")[0].children[3].textContent); }
} else {
H("5b. ts không có múi giờ (giờ VN), máy xem ở múi giờ khác"); { const vn=new Date(Date.now()+7*3600e3-5*60e3).toISOString().slice(0,19); const r=await run(full({ts:vn}),{log:false,steps:[["home","pageHome()"]]}); console.log("ts=",vn,"(5 phút trước) ->",live(r)); }
}
process.exit(0);
