import { run } from "./harness.mjs";
import { full } from "./data_gen.mjs";
const r = await run(full());
console.log("ERRORS:", r.errors);
const p=r.pages;
const pick=(k,re)=>{const m=p[k].text.match(re);console.log(k, re, "=>", m&&m.slice(0,5))};
pick("home",/\d[\d.,]* MWp|[\d.,]+% công suất lắp đặt|\d+\/\d+\s*\d+ không hoạt động|mất ~[^ ]+ k\w+/g);
console.log(p.home.text.slice(0,1500));
process.exit(0)
