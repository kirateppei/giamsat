import fs from "node:fs"; import vm from "node:vm"; import { full } from "./data_gen.mjs";
const src=fs.readFileSync(new URL("../bang_xu_ly.js", import.meta.url),"utf8"), op=process.env.ORIG_BXL, orig=op&&fs.existsSync(op)?fs.readFileSync(op,"utf8"):src;   // ORIG_BXL: bản cũ để so (không bắt buộc)
const variants={
 "String(s??'')": s=>String(s??"").replace(/[&<>"']/g,c=>"&#"+c.charCodeAt(0)+";"),
 "String(s)": s=>String(s).replace(/[&<>"']/g,c=>"&#"+c.charCodeAt(0)+";"),
 "s.replace (không String)": s=>s.replace(/[&<>"']/g,c=>"&#"+c.charCodeAt(0)+";"),
 "(s||'').replace": s=>(s||"").replace(/[&<>"']/g,c=>"&#"+c.charCodeAt(0)+";"),
};
for (const [nm,esc] of Object.entries(variants)) for (const [which,code] of [["gốc",orig],["mới",src]]) {
  const ctx={esc, stUrl:k=>"#tram="+encodeURIComponent(k), toast:()=>{}, post:async()=>({ok:1}), innerWidth:1280, console, Date, Number, String, Math, Object, isNaN, Set};
  vm.createContext(ctx); vm.runInContext(code,ctx);
  const D=full(); const res=[];
  for (const [f,arg] of [["boardHtml",[D.board,{edit:true}]],["priorityHtml",[D.board]],["acceptanceHtml",[D.nghiem_thu]]]) {
    try{ const h=ctx[f](...arg); res.push(f+":ok"+(/undefined/.test(h)?"(có 'undefined')":"")); }catch(e){ res.push(f+":LỖI "+e.message.slice(0,50)); } }
  console.log(nm.padEnd(26),which,res.join(" | "));
}
