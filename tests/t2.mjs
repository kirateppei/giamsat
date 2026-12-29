import { run } from "./harness.mjs";
import { full } from "./data_gen.mjs";
const r = await run(full(),{log:false});
const p=r.pages, d=r.doc;
const show=(k,n=900)=>console.log("\n=== "+k+"\n"+p[k].text.slice(0,n));
// injected elements per page
for (const k in p) if(p[k].inj){ const dd=new r.w.DOMParser().parseFromString(p[k].html,"text/html"); console.log(k,"inj:",[...dd.querySelectorAll("img[src='x'],[onmouseover],b b,i")].map(e=>e.outerHTML.slice(0,90)));}
console.log("sort order home:", [...d.querySelectorAll("x")].length);
await r.go("home","pageHome()");
console.log([...d.querySelectorAll("#view table.stt tbody tr")].map(tr=>tr.querySelector("td.nm b").textContent.slice(0,22)+" | "+tr.children[1].textContent));
console.log("spark paths:",[...d.querySelectorAll("#view svg.spark path")].map(x=>x.getAttribute("d").slice(0,40)));
console.log("bar widths:",[...d.querySelectorAll("#view .bar>span")].map(x=>x.getAttribute("style")));
show("suco-ds",1400); show("suco-bang",2500); show("baotri-bt",900); show("baotri-kho",900); show("baotri-td",900); show("truc",600);
show("tram0",1500); show("tram2",1200); show("thang",700); show("hieusuat",1200); show("suco-nt",900);
const td=d; await r.go("td","MT='td';pageMaint()");
console.log("ton_dong tags:",[...d.querySelectorAll("#view tbody tr")].map(tr=>tr.children[5].textContent+"→"+tr.children[5].querySelector(".tag").className));
await r.go("tram0","pageStation(D.stations[0])");
console.log("chart texts:",[...d.querySelectorAll("#view svg.chart2")][0]?.innerHTML.match(/<text[^>]*x="([\d.]+)"[^>]*>(\d+h)</g)?.slice(-3));
console.log("chuỗi cell:",[...d.querySelectorAll("#view tbody tr")].map(tr=>tr.children[4].outerHTML));
await r.go("tram5","pageStation(D.stations[5])");
const pth=d.querySelector("#view svg.chart2 path").getAttribute("d").trim().split(" ");console.log("tram5 last X:",pth.slice(-2));
process.exit(0)
