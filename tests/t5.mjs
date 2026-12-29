import { run } from "./harness.mjs";
import { full } from "./data_gen.mjs";
const D=full(); const it=D.board.blocks.chua[0];
D.board.blocks.chua=[...Array(60)].map((_,i)=>({...it,ref:"c"+i,xl:null,evidence:"Bằng chứng dài ".repeat(12),viec:"Kiểm tra và đo lại chuỗi PV ".repeat(5)}));
const r=await run(D,{log:false,steps:[["b","IV='bang';pageInc()"]]});
const w=r.w; let H=0, blobArg="(chưa gọi)";
w.HTMLCanvasElement.prototype.getContext=function(){ const cv=this; return new Proxy({measureText:t=>({width:String(t).length*14})},{get:(o,k)=>k in o?o[k]:(()=>{}),set:()=>true}); };
w.HTMLCanvasElement.prototype.toBlob=function(cb){ H=this.height; const area=this.width*this.height; cb(area>16777216?null:{}); };
w.URL.createObjectURL=b=>{ if(!b) throw new TypeError("Failed to execute 'createObjectURL': parameter 1 is null"); return "blob:x"; };
const n=r.errors.length; try{ w.eval("boardPng()"); }catch(e){ r.errors.push("THROW "+e.message); }
await new Promise(r=>setTimeout(r,20));
console.log("60 việc -> canvas 2000 x", H, "px =", (2000*H/1e6).toFixed(1),"MP (giới hạn iOS Safari ~16.7 MP)", "| lỗi:", r.errors.slice(n));
process.exit(0)
