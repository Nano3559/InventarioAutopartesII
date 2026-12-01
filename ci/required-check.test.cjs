const {test}=require("node:test");const assert=require("node:assert/strict");const {spawnSync}=require("node:child_process");const path=require("node:path");
test("el check obligatorio solo aprueba todos los componentes exitosos",()=>{
  for(const outcome of ["success","failure","cancelled","skipped","missing"]){
    const results=Object.fromEntries(["frontend","backend","python","playwright","container"].map(k=>[k,{result:"success"}]));
    if(outcome==="missing")delete results.python;else results.python.result=outcome;
    const r=spawnSync(process.execPath,[path.join(__dirname,"required-check.cjs")],{env:{...process.env,GITHUB_STEP_SUMMARY:"",CI_JOB_RESULTS:JSON.stringify(results)}});
    assert.equal(r.status,outcome==="success"?0:1);
  }
});
