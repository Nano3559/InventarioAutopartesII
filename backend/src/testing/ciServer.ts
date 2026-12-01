import { ciDatabaseUrl } from "./ciEnvironment";

async function main() {
  ciDatabaseUrl();
  const port = Number(process.env.CI_API_PORT || "4310");
  if (![4310,4311].includes(port)) throw new Error("Unexpected CI port");
  if (!process.env.JWT_SECRET || process.env.JWT_SECRET.length < 16) throw new Error("CI signing key required");
  process.env.FRONTEND_URL = "http://127.0.0.1:4173";
  process.env.MOBILE_URL = "http://127.0.0.1:4173";
  if (port === 4311) process.env.DEMAND_PYTHON = "/ci-intentionally-missing-python";
  const { default: app } = await import("../app");
  const { default: db } = await import("../config/database");
  // Import app, not server: never start the commercial replenishment scheduler.
  const server = app.listen(port,"127.0.0.1",()=>console.log(`CI API listening on ${port}`));
  const stop = () => { server.closeAllConnections(); server.close(()=>{void db.$disconnect().finally(()=>process.exit(0));}); };
  process.once("SIGTERM",stop); process.once("SIGINT",stop);
}
main().catch(()=>{console.error("CI API startup failed");process.exitCode=1;});
