import { run } from "../harness.mjs";
import { full } from "../data_gen.mjs";
for (const ts of ["2027-1-1 6:00:00","2027-01-01T06:00:00+0700","2027-01-01T06:00:00.5"]) {
 const r=await run(full({ts}),{log:false,now:Date.parse("2027-01-01T06:05:00+07:00"),steps:[]});
 console.log(process.env.TZ, JSON.stringify(ts), "ageMin=", r.w.eval("ageMin()"), "dataDay=", JSON.stringify(r.w.eval("dataDay()")), "stale=", r.doc.querySelector("#stale").textContent||"(không)"); r.dom.window.close(); }
// PNG xuất lúc
console.log(process.env.TZ, "xuất lúc (bang_xu_ly.js:209) =", new Date(Date.parse("2027-01-01T06:05:00+07:00")).toLocaleString("vi-VN"));
process.exit(0);
