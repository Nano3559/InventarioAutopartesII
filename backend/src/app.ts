import express from "express";
import cors from "cors";
import helmet from "helmet";
import { config } from "./config";
import { errorHandler } from "./shared/middlewares";
import { generalLimiter } from "./shared/middlewares/rateLimit";
import { logger } from "./shared/utils/logger";
import prisma from "./config/database";

import authRoutes from "./modules/auth/auth.routes";
import usersRoutes from "./modules/users/users.routes";
import productsRoutes from "./modules/products/products.routes";
import inventoryRoutes from "./modules/inventory/inventory.routes";
import locationsRoutes from "./modules/locations/locations.routes";
import salesRoutes from "./modules/sales/sales.routes";
import wholesaleRoutes from "./modules/wholesale/wholesale.routes";
import movementsRoutes from "./modules/movements/movements.routes";
import paymentsRoutes from "./modules/payments/payments.routes";
import returnsRoutes from "./modules/returns/returns.routes";
import requestsRoutes from "./modules/requests/requests.routes";
import costsRoutes from "./modules/costs/costs.routes";
import suppliersRoutes from "./modules/suppliers/suppliers.routes";
import pricesRoutes from "./modules/prices/prices.routes";
import reportsRoutes from "./modules/reports/reports.routes";
import dashboardRoutes from "./modules/dashboard/dashboard.routes";
import customersRoutes from "./modules/customers/customers.routes";
import publicRoutes from "./modules/public/public.routes";
import permissionsRoutes from "./modules/permissions/permissions.routes";
import notificationsRoutes from "./modules/notifications/notifications.routes";
import visionRoutes from "./modules/vision/vision.routes";
import operationsRoutes from "./modules/operations/operations.routes";
import predictionsRoutes from "./modules/predictions/predictions.routes";
import { SCENARIO_CONTRACT } from "./modules/predictions/scenarios.service";

const app = express();

// En producción el despliegue actual usa un proxy (Railway): confiar en el proxy
// para que req.ip y el rate limiting por IP funcionen correctamente (X-Forwarded-For).
if (process.env.NODE_ENV === "production") {
  app.set("trust proxy", 1);
}

app.use(helmet());
app.use(cors({
  origin: [config.frontendUrl, config.mobileUrl],
  credentials: true,
}));
const scenarioPath = /^\/api\/predictions\/{1,2}scenarios(?=\/|$)/i;
const previewPath = /^\/api\/predictions\/{1,2}scenarios\/preview\/?$/i;
app.use(express.json({ limit: "100kb", verify(req, _res, buffer) {
  // Express 4 can consume one slash at the end of the predictions mount.
  // req.path also removes the query string and handles absolute request targets.
  const request = req as express.Request & { scenarioRawJson?: string };
  if (request.method === "POST" && previewPath.test(request.path)) {
    request.scenarioRawJson = buffer.toString("utf8");
  }
} }));
app.use((err: any, req: express.Request, res: express.Response, next: express.NextFunction) => {
  if (err?.type === "entity.too.large" && scenarioPath.test(req.path)) {
    return res.status(413).json({ contractVersion: SCENARIO_CONTRACT, code: "INVALID_INPUT",
      message: "La solicitud supera el tamaño máximo permitido (100 KB)", issues: [] });
  }
  if (err?.type === "entity.parse.failed" && scenarioPath.test(req.path)) {
    return res.status(400).json({ contractVersion: SCENARIO_CONTRACT, code: "INVALID_INPUT",
      message: "JSON inválido en el cuerpo de la petición", issues: [] });
  }
  next(err);
});
app.use(express.urlencoded({ extended: true }));

app.use((req, res, next) => {
  if (req.path === "/api/health") return next();
  const start = Date.now();
  res.on("finish", () => {
    // B1: se loguea path SIN query string (req.baseUrl + req.path). Evita exponer
    // parámetros posiblemente sensibles (?q=contacto, ?nit=...) en los logs.
    logger.info("http", { method: req.method, path: `${req.baseUrl}${req.path}`, status: res.statusCode, ms: Date.now() - start, ip: req.ip });
  });
  next();
});

app.get("/api/health", (_req, res) => {
  res.json({ status: "ok", timestamp: new Date().toISOString() });
});

app.get("/api/ready", async (_req, res) => {
  try {
    await prisma.$queryRaw`SELECT 1`;
    // Una conexión activa no basta si la versión del esquema es incompatible.
    await prisma.$queryRaw`SELECT "status", "receivedQuantity" FROM "Movement" LIMIT 0`;
    await prisma.$queryRaw`SELECT "disposition", "refundAmount" FROM "Return" LIMIT 0`;
    await prisma.$queryRaw`SELECT "status", "voidedAt" FROM "Sale" LIMIT 0`;
    await prisma.$queryRaw`SELECT "bankReference", "verifiedAt" FROM "Payment" LIMIT 0`;
    await prisma.$queryRaw`SELECT "identityKey" FROM "PurchaseInvoice" LIMIT 0`;
    await prisma.$queryRaw`SELECT "code" FROM "ReceivingAccount" LIMIT 0`;
    res.json({ status: "ready" });
  } catch {
    res.status(503).json({ status: "unavailable" });
  }
});

// Limiter general de API: 300 requests / 15 minutos / IP.
// Se coloca después de /api/health para no limitar innecesariamente el health check.
app.use(generalLimiter);

app.use("/api/auth", authRoutes);
app.use("/api/operations", operationsRoutes);
app.use("/api/users", usersRoutes);
app.use("/api/products", productsRoutes);
app.use("/api/inventory", inventoryRoutes);
app.use("/api/locations", locationsRoutes);
app.use("/api/sales", salesRoutes);
app.use("/api/wholesale", wholesaleRoutes);
app.use("/api/movements", movementsRoutes);
app.use("/api/payments", paymentsRoutes);
app.use("/api/returns", returnsRoutes);
app.use("/api/requests", requestsRoutes);
app.use("/api/costs", costsRoutes);
app.use("/api/suppliers", suppliersRoutes);
app.use("/api/prices", pricesRoutes);
app.use("/api/reports", reportsRoutes);
app.use("/api/customers", customersRoutes);
app.use("/api/dashboard", dashboardRoutes);
app.use("/api/predictions", predictionsRoutes);
app.use("/api/permissions", permissionsRoutes);
app.use("/api/notifications", notificationsRoutes);
app.use("/api/public", publicRoutes);
app.use("/api/vision", visionRoutes);

// 404 JSON para rutas no definidas dentro de la API
app.use("/api", (_req, res) => {
  res.status(404).json({ message: "Ruta no encontrada" });
});

app.use(errorHandler);

export default app;
