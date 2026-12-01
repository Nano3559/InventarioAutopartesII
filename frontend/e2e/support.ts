import fs from "node:fs";
import path from "node:path";
import {randomUUID} from "node:crypto";

export const apiURL="http://127.0.0.1:4310/api";
export const authFile=(role:string)=>path.resolve(".playwright/.auth",role+".json");
export function token(role="admin"):string {
  return JSON.parse(fs.readFileSync(authFile(role),"utf8")).origins[0].localStorage.find((s:{name:string})=>s.name==="token").value;
}
export function capabilities():any {return JSON.parse(fs.readFileSync(".playwright/capabilities.json","utf8"));}
export function payload(snapshot=capabilities().snapshots.find((s:any)=>s.productId===53&&s.locationId===6)):any {
  return {contractVersion:capabilities().contractVersion,mode:"HYPOTHETICAL_SCENARIO",clientRequestId:"ci-"+randomUUID(),
    productId:snapshot.productId,locationId:snapshot.locationId,targetMonth:snapshot.targetMonth,baseSnapshotId:snapshot.baseSnapshotId,
    changes:Object.fromEntries(capabilities().supportedChanges.map((k:string)=>[k,{mode:"KEEP"}])),
    replenishment:{requested:false,policy:"MONTH_END_COMMITMENT_FLOOR_V1",safetyStockUnits:5,minimumOrderUnits:0,orderMultipleUnits:1,reviewPeriodDays:0}};
}
export const authHeaders=(role="admin")=>({Authorization:"Bearer "+token(role)});
