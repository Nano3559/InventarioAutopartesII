import { execFileSync } from "node:child_process";
import { ciDatabaseUrl } from "./ciEnvironment";
import { safeError } from "../shared/utils/safeError";
import bcrypt from "bcryptjs";

let stage="migrations";

async function main() {
  const url = ciDatabaseUrl();
  // Apply existing migrations only to the explicitly named disposable database.
  execFileSync(process.execPath, [require.resolve("prisma/build/index.js"), "migrate", "deploy"], {
    stdio: "inherit", env: { ...process.env, DATABASE_URL: url, DIRECT_URL: url },
  });
  const { PrismaClient } = await import("@prisma/client");
  const db = new PrismaClient();
  try {
    stage="location fixture";
    const store = await db.location.findFirst({ where: { name: "CI Tienda" } })
      ?? await db.location.create({ data: { name: "CI Tienda", type: "TIENDA" } });
    const permissions: Record<string,string[]> = {
      ADMIN:["*"], TIENDA:["inventario","ventas","reportes"], INVENTARIO:["inventario","movimientos","reportes"],
    };
    const password = await bcrypt.hash("CiOnlyPassword123!", 10);
    for (const roleName of Object.keys(permissions)) {
      stage="role fixture "+roleName;
      const role = await db.roleModel.upsert({where:{name:roleName},update:{permissions:permissions[roleName]},create:{name:roleName,permissions:permissions[roleName]}});
      const data = {name:`CI ${roleName}`,password,roleId:role.id,locationId:roleName === "ADMIN" ? null : store.id};
      stage="user fixture "+roleName;
      await db.user.upsert({where:{email:`${roleName.toLowerCase()}@ci.example.invalid`},update:data,create:{...data,email:`${roleName.toLowerCase()}@ci.example.invalid`}});
    }
    stage="product fixture";
    const product = await db.product.upsert({where:{itemCode:"CI-FIXTURE-001"},update:{},create:{itemCode:"CI-FIXTURE-001",name:"Producto CI aislado",manufacturer:"CI",brand:"CI",model:"CI",year:"2026",price1:120,price2:100,cost:60}});
    stage="inventory fixture";
    await db.inventory.upsert({where:{productId_locationId:{productId:product.id,locationId:store.id}},update:{stock:20},create:{productId:product.id,locationId:store.id,stock:20,minStock:2}});
    console.log("CI database migrated and fixture accounts prepared. No operational data used.");
  } finally { await db.$disconnect(); }
}
main().catch(error => { console.error("CI database preparation failed",{stage,...safeError(error)}); process.exitCode=1; });
