import { run } from "./harness.mjs"; import { full } from "./data_gen.mjs";
const D=full(); D.stations=[{key:"a|1",n:"X",v:"x",st:"fault",kwp:10,run:0,exp:5,is:[]},{key:"a|2",n:"Y",v:"x",st:"nodata",kwp:10,run:0,exp:5}]; D.events=[];
const r=await run(D,{log:false,steps:[["h","pageHome()"]]}); console.log(r.pages.h.text.match(/Inverter hoạt động.{0,30}/)?.[0]);
// ticks lineChart: vị trí nhãn 19h cũ / mới, 42 điểm
const r2=await run(full(),{log:false,steps:[["t","pageStation(D.stations[0])"]]});
console.log([...r2.doc.querySelectorAll("#view svg.chart2")][0].innerHTML.match(/<text x="[\d.]+" y="214"[^>]*>\d+h/g));
process.exit(0);
