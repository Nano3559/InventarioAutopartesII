const assert = require("node:assert/strict");
process.env.JWT_SECRET = "h4-container-local-smoke-only-secret";
process.env.DATABASE_URL = "postgresql://smoke:smoke@127.0.0.1:1/smoke?connect_timeout=1";
const db = require("/app/backend/dist/config/database").default;
let role = "ADMIN";
db.user.findUnique = async () => ({ id: 1, email: "smoke@example.invalid", locationId: 6, role: { name: role } });
db.auditLog.findFirst = async () => null;
const jwt = require("/app/backend/node_modules/jsonwebtoken");
const token = jwt.sign({userId:1}, process.env.JWT_SECRET, {algorithm:"HS256",expiresIn:"5m"});
const app = require("/app/backend/dist/app").default;
const server = app.listen(0, "127.0.0.1", async () => {
  const origin = "http://127.0.0.1:" + server.address().port;
  async function request(route, body, auth = true) {
    const res = await fetch(origin + "/api/predictions/scenarios/" + route, {
      method: body ? "POST" : "GET",
      headers: {...(auth ? {Authorization:"Bearer "+token} : {}), ...(body ? {"Content-Type":"application/json"} : {})},
      ...(body ? {body:JSON.stringify(body)} : {})
    });
    return {status:res.status,headers:res.headers,body:await res.json()};
  }
  try {
    assert.equal((await request("capabilities",null,false)).status,401);
    role="TIENDA"; assert.equal((await request("capabilities")).status,403); role="ADMIN";
    const c=await request("capabilities"); assert.equal(c.status,200); assert.equal(c.body.datasetVersion,"4.0.0"); assert.equal(c.body.snapshots.length,168);
    const s=c.body.snapshots.find(s=>s.baseSnapshotId==="calendar-2026-53-6-november");
    const b=await request("snapshots/"+s.baseSnapshotId); assert.equal(b.status,200); assert.equal(b.body.history.length,3);
    const p={contractVersion:c.body.contractVersion,mode:"HYPOTHETICAL_SCENARIO",clientRequestId:"linux-smoke",
      productId:s.productId,locationId:s.locationId,targetMonth:s.targetMonth,baseSnapshotId:s.baseSnapshotId,
      changes:Object.fromEntries(c.body.supportedChanges.map(k=>[k,{mode:"KEEP"}])),
      replenishment:{requested:false,policy:"MONTH_END_COMMITMENT_FLOOR_V1",safetyStockUnits:5,minimumOrderUnits:0,orderMultipleUnits:1,reviewPeriodDays:0}};
    const first=await request("preview",p); assert.equal(first.status,200); assert.equal(first.body.scenario.salesUnits,87.17);
    assert.equal(first.headers.get("x-scenario-delivery"),"computed");
    const replay=await request("preview",p); assert.equal(replay.status,200); assert.deepEqual(replay.body,first.body); assert.equal(replay.headers.get("x-scenario-delivery"),"replayed");
    const conflict=await request("preview",{...p,productId:1}); assert.equal(conflict.status,409);
    assert.equal(conflict.body.code,"IDEMPOTENCY_CONFLICT");
    const fs=require("node:fs/promises"), crypto=require("node:crypto");
    const key=crypto.createHash("sha256").update("1:"+p.clientRequestId).digest("hex");
    const file="/app/ml/demand/tmp/scenario-preview-cache-v1/"+key+".json";
    await fs.writeFile(file,"broken");
    const recovered=await request("preview",p); assert.equal(recovered.status,200);
    assert.equal(recovered.headers.get("x-scenario-delivery"),"computed"); assert.equal(await fs.readFile(file,"utf8"),"broken");
    assert.equal(recovered.body.scenario.salesUnits,87.17);
    console.log("PASS Linux API: ADMIN, 401/403, snapshots, inference 4.0.0, replay, 409 and cache recovery. DB mocked, no network, no migrations.");
  } catch(e) { console.error(e); process.exitCode=1; }
  finally { server.closeAllConnections(); server.close(); await db.$disconnect(); }
});
