import { run } from "../harness.mjs";
import { full } from "../data_gen.mjs";
const H=t=>console.log("\n##### "+t), sleep=ms=>new Promise(r=>setTimeout(r,ms));
const err=r=>r.doc.querySelector("#err").textContent, open=r=>!r.doc.querySelector("#app").classList.contains("hidden");
H("C1. Mất mạng lúc mở rồi có mạng lại (online)");
{ const r=await run(full(),{log:false,failFirst:true,preStore:"test-pin"}); await sleep(50);
  console.log("1:",err(r),"| OPENING:",r.w.eval("OPENING"),"RETRY_N:",r.w.eval("RETRY_N"));
  for(let i=0;i<5;i++){ r.w.dispatchEvent(new r.w.Event("online")); await sleep(30); console.log(" online lỗi lần",i+2,":",(err(r).match(/sau \d+ giây/)||[])[0],"RETRY_N",r.w.eval("RETRY_N")); }
  r.w.__fetchFail=false; const f0=r.w.__fetchCount;
  r.w.dispatchEvent(new r.w.Event("online")); r.w.dispatchEvent(new r.w.Event("online")); r.doc.dispatchEvent(new r.w.Event("visibilitychange"));
  await sleep(300); console.log("có mạng: mở:",open(r),"| fetch thêm:",r.w.__fetchCount-f0,"| OPENING:",r.w.eval("OPENING"),"RETRY_N:",r.w.eval("RETRY_N"),"| lỗi:",r.errors);
}
H("C2. Đang chờ thử lại, người dùng gõ mã sai và bấm Xem");
{ const r=await run(full(),{log:false,failFirst:true,preStore:"test-pin"}); await sleep(50);
  r.w.__fetchFail=false; r.doc.querySelector("#pin").value="sai"; r.doc.querySelector("#go").click(); await sleep(300);
  console.log("err:",err(r),"| PIN còn lưu:",r.w.localStorage.getItem("hmt_pin:/hmt/"),"| hẹn thử lại còn:",r.w.eval("RETRY_N"));
}
H("C3. Mã đúng nhưng tệp 404 lúc mở");
{ const r=await run(full(),{log:false,preStore:"test-pin",steps:[]}); }
process.exit(0);
