/** Only the disposable CI database is allowed. Never resolve a developer .env. */
export function ciDatabaseUrl(): string {
  if (process.env.REPUESTOPRO_CI !== "1") throw new Error("Set REPUESTOPRO_CI=1 for the isolated CI harness");
  let url: URL;
  try { url = new URL(process.env.DATABASE_URL || ""); }
  catch { throw new Error("CI requires an explicit local DATABASE_URL"); }
  if (!["postgresql:", "postgres:"].includes(url.protocol)
      || !["127.0.0.1", "localhost", "[::1]"].includes(url.hostname)
      || decodeURIComponent(url.pathname) !== "/repuestopro_ci") {
    throw new Error("CI only accepts the local disposable database repuestopro_ci");
  }
  process.env.DIRECT_URL = url.toString();
  return url.toString();
}
