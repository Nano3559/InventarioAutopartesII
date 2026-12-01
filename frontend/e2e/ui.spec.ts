import {test,expect} from "@playwright/test";
import {apiURL,authFile,authHeaders,capabilities} from "./support";
import fs from "node:fs/promises";

test("UI: login ADMIN real, dashboard y navegación a predicciones",async({page})=>{
  await page.goto("/login");await page.getByPlaceholder("correo@ejemplo.com").fill("admin@ci.example.invalid");
  await page.locator('input[type="password"]').fill("CiOnlyPassword123!");
  await page.locator('button[type="submit"]').click();await expect(page).toHaveURL(/\/panel$/);
  await expect(page.getByRole("heading",{name:"Dashboard",exact:true})).toBeVisible();
  await page.getByRole("link",{name:"Predicción de ventas"}).click();await expect(page.getByRole("heading",{name:"Predicción de ventas",exact:true})).toBeVisible();
});
test.describe("ADMIN autenticado",()=>{
  test.use({storageState:authFile("admin")});
  test("UI: agosto–octubre coincide, conserva selección, recarga y predice noviembre",async({page})=>{
    await page.goto("/panel/prediccion?modo=demo&productId=53&locationId=6");
    await expect(page.getByRole("combobox",{name:"Producto",exact:true})).toHaveValue("53");
    const reference=capabilities().snapshots.find((s:any)=>s.productId===53&&s.locationId===6);
    const totals=reference.historyMonthly.slice(-3).map((h:any)=>h.units);
    const cards=page.getByRole("region",{name:"Resumen de ventas mensuales"});
    await expect(cards.locator("dd")).toHaveCount(3);
    for(let i=0;i<3;i++)await expect(cards.locator("dd").nth(i)).toContainText(String(totals[i]));
    const titles=await page.getByRole("img",{name:"Ventas del dataset del periodo seleccionado de 2026"}).locator("title").allTextContents();
    expect(titles.slice(-3)).toEqual(["agosto","septiembre","octubre"].map((m,i)=>`${m} de 2026: ${totals[i]} unidades`));
    await page.getByRole("button",{name:/Predecir y comparar/}).click();
    await expect(page.getByRole("combobox",{name:"Producto",exact:true})).toHaveValue("53");await expect(page.getByRole("combobox",{name:"Tienda",exact:true})).toHaveValue("6");
    await expect(page.getByRole("combobox",{name:"Mes de predicción",exact:true})).toHaveValue("2026-11");
    const previous=page.getByRole("region",{name:"Ventas anteriores para la predicción"});
    for(let i=0;i<3;i++)await expect(previous.locator("dd").nth(i)).toContainText(String(totals[i]));
    await page.reload();await expect(page.getByRole("combobox",{name:"Producto",exact:true})).toHaveValue("53");
    await expect(page.getByRole("combobox",{name:"Tienda",exact:true})).toHaveValue("6");
    const response=page.waitForResponse(r=>r.url().endsWith("/scenarios/preview")&&r.request().method()==="POST");
    await page.getByRole("button",{name:"Comparar base e hipótesis"}).click();const body=await (await response).json();
    expect(body.targetMonth).toBe("2026-11");expect(body.productId).toBe(53);expect(body.locationId).toBe(6);
    await expect(page.getByRole("heading",{name:"Comparación",exact:true})).toBeVisible();
    await expect(page.getByRole("img",{name:"Comparación visual base e hipótesis"})).toBeVisible();
    const chart=page.getByRole("figure",{name:"Histórico mensual y pronósticos del escenario"});
    await chart.getByText("Datos de la gráfica",{exact:true}).click();
    await expect(chart.getByRole("row").filter({hasText:"Pronóstico base"}).locator("td").nth(1)).toHaveText(String(body.baseline.salesUnits));
  });
  test("UI: cambiar producto o tienda retira el resultado anterior",async({page})=>{
    await page.goto("/panel/prediccion?modo=escenarios&productId=53&locationId=6");
    await page.getByRole("button",{name:"Comparar base e hipótesis"}).click();await expect(page.getByRole("heading",{name:"Comparación",exact:true})).toBeVisible();
    await page.getByRole("combobox",{name:"Producto",exact:true}).selectOption("1");await expect(page.getByRole("heading",{name:"Comparación",exact:true})).toHaveCount(0);
    await page.getByRole("combobox",{name:"Tienda",exact:true}).selectOption("5");
    const response=page.waitForResponse(r=>r.url().endsWith("/scenarios/preview")&&r.request().method()==="POST");
    await page.getByRole("button",{name:"Comparar base e hipótesis"}).click();const body=await (await response).json();
    expect(body.productId).toBe(1);expect(body.locationId).toBe(5);
  });
  test("UI: precio válido, cantidades, reposición y exportación con API real",async({page})=>{
    await page.goto("/panel/prediccion?modo=escenarios&productId=53&locationId=6");
    await expect(page.getByRole("button",{name:"Comparar base e hipótesis"})).toBeEnabled();
    const base=await (await page.request.get(apiURL+"/predictions/scenarios/snapshots/calendar-2026-53-6-november",{headers:authHeaders()})).json();
    await page.getByRole("checkbox",{name:"Modificar Precios"}).check();
    await page.getByLabel("Nuevo precio por menor (Bs/unidad)",{exact:true}).fill((Number(base.retail)*1.1).toFixed(4));
    await page.getByLabel("Nuevo precio por mayor (Bs/unidad)",{exact:true}).fill((Number(base.wholesale)*1.1).toFixed(4));
    await page.getByRole("checkbox",{name:"Calcular reposición"}).check();await page.getByLabel("Seguridad (unidades)",{exact:true}).fill("100");
    const pending=page.waitForResponse(r=>r.url().endsWith("/scenarios/preview")&&r.request().method()==="POST");
    await page.getByRole("button",{name:"Comparar base e hipótesis"}).click();const body=await (await pending).json();
    expect(body.impacts.some((i:any)=>i.field.includes("price"))).toBe(true);
    await expect(page.getByRole("heading",{name:/Reposición:/})).toBeVisible();
    const download=page.waitForEvent("download");await page.getByRole("button",{name:"Exportar evidencia JSON de esta comparación"}).click();
    const file=await download;expect(file.suggestedFilename()).toMatch(/\.json$/);
    const exported=JSON.parse(await fs.readFile((await file.path())!,"utf8"));
    expect(exported.result.scenarioId).toBe(body.scenarioId);expect(exported.selection.targetMonth).toBe("2026-11");
    expect(exported.selection.productId).toBe(body.productId);expect(exported.selection.locationId).toBe(body.locationId);
    expect(exported.provenance.delivery).toBe("computed");
    await page.getByRole("checkbox",{name:"Modificar Ventas previas"}).check();
    await expect(page.getByRole("heading",{name:"Comparación",exact:true})).toHaveCount(0);
    await page.getByLabel("Unidades por menor",{exact:true}).first().fill("10");
    await page.getByRole("button",{name:"Comparar base e hipótesis"}).click();await expect(page.getByRole("heading",{name:"Comparación",exact:true})).toBeVisible();
  });
  test("UI: validación rechaza precios incoherentes y permite corregirlos",async({page})=>{
    await page.goto("/panel/prediccion?modo=escenarios&productId=53&locationId=6");
    await expect(page.getByRole("button",{name:"Comparar base e hipótesis"})).toBeEnabled();
    await page.getByRole("checkbox",{name:"Modificar Precios"}).check();
    await page.getByLabel("Nuevo precio por menor (Bs/unidad)",{exact:true}).fill("100");
    await page.getByLabel("Nuevo precio por mayor (Bs/unidad)",{exact:true}).fill("200");
    await page.getByRole("button",{name:"Comparar base e hipótesis"}).click();
    await expect(page.getByRole("alert")).toBeVisible();await expect(page.getByRole("heading",{name:"Comparación",exact:true})).toHaveCount(0);
    await page.getByRole("checkbox",{name:"Modificar Precios"}).uncheck();
    await page.getByRole("button",{name:"Comparar base e hipótesis"}).click();
    await expect(page.getByRole("heading",{name:"Comparación",exact:true})).toBeVisible();
  });
  test("UI: abstención muestra indisponibilidad sin fabricar una cifra",async({page})=>{
    await page.goto("/panel/prediccion?modo=escenarios&productId=53&locationId=6");
    await expect(page.getByRole("button",{name:"Comparar base e hipótesis"})).toBeEnabled();
    await page.getByRole("checkbox",{name:"Modificar Stock",exact:true}).check();
    await page.getByLabel("Unidades físicas vendibles al corte",{exact:true}).fill("100000");
    await page.getByRole("button",{name:"Comparar base e hipótesis"}).click();
    await expect(page.getByText("El modelo no puede estimar este escenario.",{exact:true})).toBeVisible();
  });
  test("UI: indisponibilidad real del runtime muestra error sin resultado falso",async({page})=>{
    await page.route("**/api/predictions/scenarios/capabilities",async route=>{
      const response=await route.fetch({url:"http://127.0.0.1:4311/api/predictions/scenarios/capabilities"});
      await route.fulfill({response});
    });
    await page.goto("/panel/prediccion?modo=escenarios&productId=53&locationId=6");
    await expect(page.getByRole("region",{name:"Escenarios ampliados"})).toContainText(/no.*disponible|no se pudo|no coincide/i);
    await expect(page.getByRole("heading",{name:"Comparación",exact:true})).toHaveCount(0);
  });
});
test("UI: TIENDA no accede a predicciones aunque escriba la URL",async({browser})=>{
  const context=await browser.newContext({storageState:authFile("tienda")});const page=await context.newPage();
  await page.goto("http://127.0.0.1:4173/panel/prediccion");await expect(page).toHaveURL(/\/panel$/);
  await expect(page.getByRole("link",{name:"Predicción de ventas"})).toHaveCount(0);await context.close();
});
