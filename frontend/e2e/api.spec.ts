import {test,expect} from "@playwright/test";
import {apiURL,authHeaders,payload,capabilities} from "./support";

test("API: ADMIN consulta capacidades e historial congelado",async({request})=>{
  const res=await request.get(apiURL+"/predictions/scenarios/capabilities",{headers:authHeaders()});
  expect(res.status()).toBe(200);const caps=await res.json();
  expect(caps.datasetVersion).toBe("4.0.0");expect(caps.forecastMonth).toBe("2026-11");expect(caps.snapshots).toHaveLength(168);
  const p=payload();const base=await request.get(apiURL+"/predictions/scenarios/snapshots/"+p.baseSnapshotId,{headers:authHeaders()});
  expect(base.status()).toBe(200);expect((await base.json()).history.map((h:any)=>h.month)).toEqual(["2026-08","2026-09","2026-10"]);
});
test("API: sesión ausente, token inválido y roles no ADMIN se rechazan",async({request})=>{
  const route=apiURL+"/predictions/scenarios/capabilities";
  expect((await request.get(route)).status()).toBe(401);
  expect((await request.get(route,{headers:{Authorization:"Bearer invalid"}})).status()).toBe(401);
  for(const role of ["tienda","inventario"])expect((await request.get(route,{headers:authHeaders(role)})).status()).toBe(403);
});
test("API: predicción, repetición y conflicto conservan trazabilidad",async({request})=>{
  const p=payload(),url=apiURL+"/predictions/scenarios/preview";
  const first=await request.post(url,{headers:authHeaders(),data:p});expect(first.status()).toBe(200);
  const body=await first.json();expect(body.scenario.salesUnits).toBe(87.17);expect(body.deltaSalesUnits).toBe(0);
  expect(first.headers()["x-scenario-delivery"]).toBe("computed");
  const replay=await request.post(url,{headers:authHeaders(),data:p});expect(replay.status()).toBe(200);
  expect(await replay.json()).toEqual(body);expect(replay.headers()["x-scenario-delivery"]).toBe("replayed");
  const conflict=await request.post(url,{headers:authHeaders(),data:{...p,productId:1}});
  expect(conflict.status()).toBe(409);expect((await conflict.json()).code).toBe("IDEMPOTENCY_CONFLICT");
});
test("API: parámetros, precios y snapshot inválidos se rechazan",async({request})=>{
  const url=apiURL+"/predictions/scenarios/preview";
  for(const kind of ["extra","price","snapshot"]) {
    const p=payload();if(kind==="extra")p.target_ventas_mes=99;
    if(kind==="price")p.changes.prices={mode:"SET_PRICES",retailPriceBs:"100",wholesalePriceBs:"200",effectiveAt:"2026-11-01T00:00:00-04:00"};
    if(kind==="snapshot")p.baseSnapshotId="calendar-2026-missing";
    const res=await request.post(url,{headers:authHeaders(),data:p});expect(res.status()).toBe(kind==="snapshot"?409:400);
    expect((await res.json()).contractVersion).toBe(capabilities().contractVersion);
  }
});
test("API: fuera del dominio produce abstención, nunca cero inventado",async({request})=>{
  const p=payload();p.changes.stock={mode:"SET_SELLABLE_STOCK",sellablePhysicalUnits:100000};p.replenishment.requested=true;
  const res=await request.post(apiURL+"/predictions/scenarios/preview",{headers:authHeaders(),data:p});expect(res.status()).toBe(200);
  const body=await res.json();expect(body.scenario.salesUnits).toBeNull();expect(body.scenario.reason).toBe("OUTSIDE_TRAINING_RANGE");
  expect(body.replenishment.status).toBe("INCOMPLETE");expect(body.replenishment.suggestedUnits).toBeNull();
});
test("API: reposición respeta compromisos, seguridad y posición disponible",async({request})=>{
  const p=payload();p.replenishment.requested=true;p.replenishment.safetyStockUnits=100;
  p.changes.stock={mode:"SET_SELLABLE_STOCK",sellablePhysicalUnits:20};
  const res=await request.post(apiURL+"/predictions/scenarios/preview",{headers:authHeaders(),data:p});expect(res.status()).toBe(200);
  const body=await res.json(),r=body.replenishment;
  expect(r.status).toBe("OK_MONTH_END_ESTIMATE");
  expect(r.requiredUnits).toBe(Math.ceil(Math.max(body.scenario.salesUnits,r.committedUnitsWithinHorizon))+100);
  expect(r.suggestedUnits).toBe(Math.max(0,r.requiredUnits-r.availablePositionUnits));expect(r.suggestedUnits).toBeGreaterThan(0);
});
test("API: runtime no disponible responde 503 sin detalles internos",async({request})=>{
  const res=await request.get("http://127.0.0.1:4311/api/predictions/scenarios/capabilities",{headers:authHeaders()});
  expect(res.status()).toBe(503);const body=await res.json();expect(body.code).toBe("MODEL_UNAVAILABLE");
  expect(JSON.stringify(body)).not.toMatch(/ci-intentionally|Traceback|password|DATABASE_URL/);
});
