import { run } from "../harness.mjs";
import { full } from "../data_gen.mjs";
const TZ=process.env.TZ;
const info = async (label, ts, nowIso, over={}) => {
  const D = full({ ts, ...over });
  const r = await run(D, { log:false, now: Date.parse(nowIso), steps:[["thang","MC='';pageMonth()"],["hs","PS='ngay';pagePerf()"],["bt","MT='bt';pageMaint()"],["truc","pageDuty()"]] });
  const doc=r.doc;
  const T=r.pages;
  const yt = T.thang.text.match(/Sản lượng năm (\d+)/)?.[1];
  // highlighted month
  r.w.eval("MC='';pageMonth()");
  const rects=[...doc.querySelectorAll("#view svg.chart2 rect")];
  // year chart is the last chart2 with 12 rects
  const ysvg=[...doc.querySelectorAll("#view .card")].find(c=>/Sản lượng năm/.test(c.textContent));
  const hl = ysvg ? [...ysvg.querySelectorAll("rect")].findIndex(x=>x.getAttribute("fill")==="#f5b301")+1 : null;
  const note = ysvg ? /Số tháng 1–9/.test(ysvg.textContent) : null;
  const K=(html)=>{const d=doc.createElement("div");d.innerHTML=html;return [...d.querySelectorAll(".kpi")].map(k=>[k.querySelector(".l")?.textContent,k.querySelector(".v")?.textContent,k.querySelector(".s")?.textContent])};
  const km=K(T.thang.html), kh=K(T.hs.html);
  const ml = km[0][0]+"="+km[0][1]+" TB/ngày="+km[1][1]+"("+km[1][2]+")";
  const best = km[2][1]+" "+km[2][2];
  const hs = [null, kh[2][1], kh[2][2]];
  const bty = T.bt.text.match(/Bảo trì từng dự án năm (\d+)/)?.[1];
  const wash = [...T.bt.text.matchAll(/(Trạm [ACE]) — (\d+|chưa)[^,]*/g)].map(m=>m[1]+":"+m[2]).join(" ");
  const stale = doc.querySelector("#stale").textContent || "(không)";
  const truc = T.truc.text.match(/Trực hôm nay \(([^)]*)\)/)?.[1];
  console.log(`[${label}] ts=${ts} now=${nowIso} TZ=${TZ}\n   năm=${yt} thángTô=${hl} ghiChú2026=${note} | month_label=${ml} | best=${best} | hs TB/ngày=${hs?.[1]} dm=${hs?.[2]} | bảoTrì năm=${bty} | ${wash}\n   stale=${stale} | trực=${truc} | errs=${r.errors.filter(e=>!/scrollTo/.test(e)).length}`);
  r.dom.window.close();
  return r;
};
const ym26=[1,2,3,4,5,6,7,8,9,10,9000,12000];
const ym27=[300,0,0,0,0,0,0,0,0,0,0,0];
const st = (ym, days, m) => { const D=full(); return D.stations.map(s=>({...s, ym: s.ym?ym:s.ym, days: s.days&&s.days.length?days:s.days, m: s.m?m:s.m})); };
const S26 = { stations: st(ym26,[400,380,0,410,...Array(27).fill(350)],5000), month: 8000, month_label:"12/2026",
  bao_tri:[{n:"Trạm A",c:"x",w:2,std:[24,24],lw:"31/12/2026"},{n:"Trạm C",c:"x",w:0,std:[24,24],lw:"2026-12-01"},{n:"Trạm E",c:"x",w:1,std:[24,24],lw:"01/01/2027"}],
  truc:{tuan:[{thu:"T5",d:"31/12",truc:"An"},{thu:"T6",d:"01/01",truc:"Bình"},{thu:"T7",d:"02/01",truc:"Chi"}],thang:[],le:[]} };
const S27 = { ...S26, stations: st(ym27,[300],300), month: 300, month_label:"01/2027" };
await info("A 31/12 23:50 xem 23:55", "2026-12-31T23:50:00+07:00", "2026-12-31T23:55:00+07:00", {...S26, night:1});
await info("B 31/12 23:55 xem 01/01 00:30 (đêm)", "2026-12-31T23:55:00+07:00", "2027-01-01T00:30:00+07:00", {...S26, night:1});
await info("B' 31/12 23:55 xem 01/01 00:30 (night=0)", "2026-12-31T23:55:00+07:00", "2027-01-01T00:30:00+07:00", {...S26, night:0});
await info("B'' 31/12 23:55 xem 01/01 04:30 (máy ngủ)", "2026-12-31T23:55:00+07:00", "2027-01-01T04:30:00+07:00", {...S26, night:1});
await info("C 01/01 00:05 số đêm (month vẫn T12)", "2027-01-01T00:05:00+07:00", "2027-01-01T00:10:00+07:00", {...S26, night:1});
await info("C2 01/01 00:05 server đã reset tháng", "2027-01-01T00:05:00+07:00", "2027-01-01T00:10:00+07:00", {...S27, month:0, stations: st(ym27.map(()=>0),[0],0), night:1});
for (const ts of ["2027-01-01T06:00:00+07:00","2027-01-01T06:00:00","2027-01-01 06:00:00","2027-01-01T06:00:00.123456","2027-01-01T06:00:00.123456+07:00","2026-12-31T23:00:00Z","2026-12-31T23:00:00.123456Z"])
  await info("D 01/01 06:00 fmt", ts, "2027-01-01T06:05:00+07:00", S27);
await info("E 02/01 06:00", "2027-01-02T06:00:00", "2027-01-02T06:05:00+07:00", {...S27, month:600});
await info("F 07/01 12:00", "2027-01-07T12:00:00", "2027-01-07T12:05:00+07:00", {...S27, month:12000});
await info("G 08/01 12:00", "2027-01-08 12:00:00", "2027-01-08T12:05:00+07:00", {...S27, month:14000});
process.exit(0);
