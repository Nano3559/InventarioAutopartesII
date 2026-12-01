const fs=require("node:fs");
const jobs=JSON.parse(process.env.CI_JOB_RESULTS || "{}");
const expected=["frontend","backend","python","playwright","container"];
const lines=["## Resultado de integración","","| Componente | Resultado |","|---|---|"];
let failed=false;
for(const name of expected){const result=jobs[name]?.result || "missing";lines.push("| "+name+" | "+result+" |");if(result!=="success")failed=true;}
if(process.env.GITHUB_STEP_SUMMARY)fs.appendFileSync(process.env.GITHUB_STEP_SUMMARY,lines.join("\n")+"\n");
console.log(lines.join("\n"));if(failed)process.exitCode=1;
