import { readDemoPasswords } from "../src/shared/utils/demoCredentials";
import { assertDemoDatabase } from "../src/shared/utils/demoSafety";
import { PrismaClient } from "@prisma/client";
import bcrypt from "bcryptjs";
import { seedData } from "./seed-data";

const prisma = new PrismaClient();

async function main() {
  assertDemoDatabase(process.env.DATABASE_URL);
  const passwords = readDemoPasswords();
  console.log("Sembrando datos iniciales...");

  // Roles
  const adminRole = await prisma.roleModel.upsert({
    where: { name: "ADMIN" },
    update: {},
    create: { name: "ADMIN", permissions: ["*"] },
  });

  const tiendaRole = await prisma.roleModel.upsert({
    where: { name: "TIENDA" },
    update: {
      permissions: ["ventas", "ventas-mayor", "inventario", "solicitudes", "devoluciones", "reportes"],
      columnConfig: {
        inventario: ["ID", "Fabricante", "Producto", "Marca", "Modelo", "Año", "Detalles", "Cód. OEM", "Cód. Fábrica", "Imagen", "Precio 1", "Precio 2", "Stock", "Acciones"],
        ventas: ["ID", "Fecha", "Cliente", "Tienda", "Vendedor", "Total", "Estado", "Acciones"],
        __categorias: ["Frenos", "Motor", "Eléctrico"],
      },
    },
    create: {
      name: "TIENDA",
      permissions: ["ventas", "ventas-mayor", "inventario", "solicitudes", "devoluciones", "reportes"],
      columnConfig: {
        inventario: ["ID", "Fabricante", "Producto", "Marca", "Modelo", "Año", "Detalles", "Cód. OEM", "Cód. Fábrica", "Imagen", "Precio 1", "Precio 2", "Stock", "Acciones"],
        ventas: ["ID", "Fecha", "Cliente", "Tienda", "Vendedor", "Total", "Estado", "Acciones"],
        __categorias: ["Frenos", "Motor", "Eléctrico"],
      },
    },
  });

  const inventarioRole = await prisma.roleModel.upsert({
    where: { name: "INVENTARIO" },
    update: {},
    create: { name: "INVENTARIO", permissions: ["movimientos", "inventario", "solicitudes", "reportes"] },
  });

  console.log("Roles creados:", { adminRole: adminRole.id, tiendaRole: tiendaRole.id, inventarioRole: inventarioRole.id });

  // Ubicaciones: 4 almacenes + 3 tiendas
  const ubicaciones = [
    { name: "Almacén 1", type: "ALMACEN" as const, address: "Direccion de demostracion" },
    { name: "Almacén 2", type: "ALMACEN" as const, address: "Direccion de demostracion" },
    { name: "Almacén 3", type: "ALMACEN" as const, address: "Direccion de demostracion" },
    { name: "Almacén 4", type: "ALMACEN" as const, address: "Direccion de demostracion" },
    { name: "Tienda 1", type: "TIENDA" as const, address: "Direccion de demostracion" },
    { name: "Tienda 2", type: "TIENDA" as const, address: "Direccion de demostracion" },
    { name: "Tienda 3", type: "TIENDA" as const, address: "Direccion de demostracion" },
  ];

  const ubicacionesCreadas = [];
  for (const u of ubicaciones) {
    const ubicacion = await prisma.location.upsert({
      where: { id: ubicaciones.indexOf(u) + 1 },
      update: {},
      create: u,
    });
    ubicacionesCreadas.push(ubicacion);
  }

  console.log("Ubicaciones creadas:", ubicacionesCreadas.length);

  // Categorías iniciales
  const categorias = ["Frenos", "Motor", "Suspensión", "Eléctrico", "Carrocería", "Transmisión", "Filtros"];
  for (const cat of categorias) {
    await prisma.category.upsert({
      where: { id: categorias.indexOf(cat) + 1 },
      update: {},
      create: { name: cat },
    });
  }

  console.log("Categorías creadas:", categorias.length);

  // Usuario admin
  const hashedPassword = await bcrypt.hash(passwords.admin, 10);
  const adminUser = await prisma.user.upsert({
    where: { email: "admin@demo.example.invalid" },
    update: {},
    create: {
      name: "Administrador",
      email: "admin@demo.example.invalid",
      password: hashedPassword,
      roleId: adminRole.id,
      locationId: null,
    },
  });

  console.log("Usuario admin creado:", adminUser.email);

  // Usuarios de tienda
  const tiendaPassword = await bcrypt.hash(passwords.store, 10);
  const tiendaUsers = [
    { name: "Vendedor Tienda 1", email: "tienda1@demo.example.invalid", locationId: ubicacionesCreadas[4].id },
    { name: "Vendedor Tienda 2", email: "tienda2@demo.example.invalid", locationId: ubicacionesCreadas[5].id },
    { name: "Vendedor Tienda 3", email: "tienda3@demo.example.invalid", locationId: ubicacionesCreadas[6].id },
  ];

  for (const tu of tiendaUsers) {
    await prisma.user.upsert({
      where: { email: tu.email },
      update: {},
      create: {
        name: tu.name,
        email: tu.email,
        password: tiendaPassword,
        roleId: tiendaRole.id,
        locationId: tu.locationId,
      },
    });
  }

  console.log("Usuarios de tienda creados:", tiendaUsers.length);

  // Usuario de inventario
  const inventarioPassword = await bcrypt.hash(passwords.inventory, 10);
  await prisma.user.upsert({
    where: { email: "inventario@demo.example.invalid" },
    update: {},
    create: {
      name: "Encargado Inventario",
      email: "inventario@demo.example.invalid",
      password: inventarioPassword,
      roleId: inventarioRole.id,
      locationId: ubicacionesCreadas[0].id,
    },
  });

  console.log("Usuario de inventario creado");

  // Usuario de tienda adicional (demo adicional) — rol TIENDA con categorías limitadas
  const vendedorPassword = await bcrypt.hash(passwords.seller, 10);
  await prisma.user.upsert({
    where: { email: "vendedor@demo.example.invalid" },
    update: { roleId: tiendaRole.id, locationId: ubicacionesCreadas[4].id, password: vendedorPassword },
    create: {
      name: "Vendedor demo adicional",
      email: "vendedor@demo.example.invalid",
      password: vendedorPassword,
      roleId: tiendaRole.id,
      locationId: ubicacionesCreadas[4].id,
    },
  });

  console.log("Usuario TIENDA (demo adicional) creado");

  await seedData(prisma);

  console.log("\n=== Datos iniciales sembrados correctamente ===");
  console.log("Entorno de demostración local creado. No utilizar estas cuentas en producción.");
}

main()
  .catch((e) => {
    console.error("Error al sembrar datos:", e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
