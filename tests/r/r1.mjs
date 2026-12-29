import { run } from "../harness.mjs";
import { full } from "../data_gen.mjs";
const H=t=>console.log("\n##### "+t), sleep=ms=>new Promise(r=>setTimeout(r,ms));
const stale=r=>r.doc.querySelector("#stale").textContent, live=r=>r.doc.querySelector("#liveSide").textContent.trim();
async function setup(){
  const r=await run(full(),{log:false,steps:[["h","location.hash='';pageHome()"]]});
  await sleep(20);
  const chip=r.doc.querySelector("#view .ichip.more:not(.less)"); chip.click();   // mở rộng danh sách lỗi
  const D2=full({luc:"10:07 29/12",power:999}); D2.ts=new Date(Date.now()+7*3600000).toISOString().slice(0,19)+"+07:00";
  r.w.__enc=await r.encrypt(D2,"test-pin",1000);
  await r.w.eval("refresh()"); await sleep(20);
  return r;
}
H("A. NEXT đang giữ, người xem chuyển trang (hashchange)");
{ const r=await setup();
  console.log("giữ NEXT:",r.w.eval("!!NEXT"),"| banner:",stale(r));
  r.w.location.hash="#suco"; await sleep(50);
  console.log("sau chuyển trang: D.power=",r.w.eval("D.power"),"NEXT còn:",r.w.eval("!!NEXT"),"| có nút Thu gọn:",!!r.doc.querySelector(".ichip.less"),"| banner:",stale(r));
}
H("B. NEXT đang giữ rồi mất mạng 3 giờ");
{ const r=await setup();
  r.w.__fetchFail=true;
  const RD=r.w.Date,off=3*3600000; r.w.eval(`(()=>{const B=Date;window.Date=class extends B{constructor(...a){super(...(a.length?a:[B.now()+${off}]))}static now(){return B.now()+${off}}}})()`);
  await r.w.eval("refresh()"); await sleep(20);
  console.log("LOAD_ERR:",r.w.eval("LOAD_ERR"),"\n banner:",stale(r),"\n liveSide:",live(r),"| NEXT còn:",r.w.eval("!!NEXT"));
  r.doc.querySelector(".ichip.less").click(); await sleep(20);
  console.log(" sau Thu gọn banner:",stale(r),"| live:",live(r));
}
H("H. Thu gọn → vẽ NEXT; >10 phút → tự vẽ");
{ const r=await setup(); r.doc.querySelector(".ichip.less").click(); await sleep(20);
  console.log("Thu gọn: D.power=",r.w.eval("D.power"),"NEXT:",r.w.eval("!!NEXT"),"banner:",JSON.stringify(stale(r)));
  const r2=await setup(); r2.w.eval("NEXT_AT=Date.now()-601000"); await r2.w.eval("refresh()"); await sleep(20);
  console.log(">10 phút: D.power=",r2.w.eval("D.power"),"còn mở rộng:",!!r2.doc.querySelector(".ichips.all"));
}
process.exit(0);
