import {defineConfig,devices} from "@playwright/test";
import path from "node:path";
import fs from "node:fs";
import {fileURLToPath} from "node:url";

const configDir=path.dirname(fileURLToPath(import.meta.url));
const python=path.resolve(configDir,"../ml/demand/.venv",process.platform==="win32"?"Scripts/python.exe":"bin/python");
export default defineConfig({
  testDir:"./e2e",timeout:90000,expect:{timeout:15000},fullyParallel:false,
  forbidOnly:!!process.env.CI,retries:process.env.CI?1:0,workers:1,
  outputDir:"./test-results",
  reporter:[["list"],["html",{outputFolder:"playwright-report",open:"never"}],["junit",{outputFile:"test-results/playwright.xml"}]],
  globalSetup:"./e2e/global-setup.ts",
  use:{baseURL:"http://127.0.0.1:4173",trace:"retain-on-failure",screenshot:"only-on-failure",video:"retain-on-failure"},
  projects:[{name:"API",testMatch:/api\.spec\.ts/},{name:"Chromium",testMatch:/ui\.spec\.ts/,use:{...devices["Desktop Chrome"]}}],
  webServer:{command:"node ../ci/start-services.cjs",url:"http://127.0.0.1:4173",reuseExistingServer:false,timeout:90000,
    env:{REPUESTOPRO_CI:"1",JWT_SECRET:"ci-only-signing-key-not-for-production",DEMAND_PYTHON:process.env.DEMAND_PYTHON || (fs.existsSync(python)?python:"python")},stdout:"pipe",stderr:"pipe"},
});
