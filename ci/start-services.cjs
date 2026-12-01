const {spawn} = require("node:child_process");
const path = require("node:path");
const root = path.resolve(__dirname,"..");
const children=[];
function launch(args,cwd,extra={}) {
  const child=spawn(process.execPath,args,{cwd,env:{...process.env,...extra},stdio:"inherit",windowsHide:true});
  children.push(child);
  child.on("error",()=>stop(1));
  child.on("exit",code=>{
    if(!stopping)stop(code || 1);
    else if(children.every(p=>p.exitCode!==null || p.signalCode!==null))process.exit(exitCode);
  });
}
let stopping=false;
let exitCode=0;
function stop(code=0) {
  if(stopping)return;stopping=true;exitCode=code;
  for(const child of children)child.kill("SIGTERM");
  setTimeout(()=>{for(const child of children)child.kill("SIGKILL");process.exit(code);},5000);
}
process.once("SIGTERM",()=>stop());process.once("SIGINT",()=>stop());
const backend=path.join(root,"backend");
for(const port of [4310,4311])launch(["--import","tsx","src/testing/ciServer.ts"],backend,{CI_API_PORT:String(port)});
launch([path.join(root,"frontend/node_modules/vite/bin/vite.js"),"preview","--host","127.0.0.1","--port","4173","--strictPort"],path.join(root,"frontend"));
