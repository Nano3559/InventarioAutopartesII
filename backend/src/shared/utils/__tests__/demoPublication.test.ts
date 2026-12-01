import { test } from "node:test";
import assert from "node:assert/strict";
import { readDemoPasswords } from "../demoCredentials";
import { suppliersSeed, customersSeed, importersSeed } from "../demoFixtures";

const env = Object.fromEntries(["ADMIN", "STORE", "INVENTORY", "SELLER"].map((role) => [
  `DEMO_${role}_PASSWORD`, `isolated-test-only-${role.toLowerCase()}`,
]));

test("demo credentials have no fallback and fail without exposing supplied values", () => {
  assert.throws(() => readDemoPasswords({}), /DEMO_ADMIN_PASSWORD/);
  for (const key of Object.keys(env)) {
    for (const value of [undefined, "short", " ".repeat(16), "x".repeat(73), "é".repeat(37), " leading-space-value"]) {
      const input = { ...env, [key]: value };
      assert.throws(() => readDemoPasswords(input), (error: unknown) => {
        assert.ok(error instanceof Error);
        assert.ok(error.message.startsWith(key + ":"));
        if (value) assert.ok(!error.message.includes(value));
        return true;
      });
    }
  }
});

test("explicit role passwords are preserved without changing the caller's environment", () => {
  const input = Object.freeze({ ...env });
  const result = readDemoPasswords(input);
  assert.equal(result.admin, env.DEMO_ADMIN_PASSWORD);
  assert.equal(result.store, env.DEMO_STORE_PASSWORD);
  assert.equal(result.inventory, env.DEMO_INVENTORY_PASSWORD);
  assert.equal(result.seller, env.DEMO_SELLER_PASSWORD);
  assert.deepEqual(input, env);
  assert.equal(readDemoPasswords({ ...env, DEMO_ADMIN_PASSWORD: "é".repeat(36) }).admin, "é".repeat(36));
});

test("demo contacts cannot introduce deliverable emails, phone numbers or tax identifiers", () => {
  assert.deepEqual([suppliersSeed.length, customersSeed.length, importersSeed.length], [8, 15, 10]);
  for (const records of [suppliersSeed, customersSeed]) {
    assert.equal(new Set(records.map((row) => row.name)).size, records.length);
    for (const row of records) {
      assert.match(row.name, /demo \d{2}$/);
      assert.equal(row.phone, null);
      assert.equal(row.nit, null);
    }
  }
  for (const row of importersSeed) {
    assert.match(row.email, /@demo\.example\.invalid$/);
    assert.equal(row.phone, null);
  }
});
