/** Explicit local-demo credentials. Never log values or silently supply defaults. */
export function readDemoPasswords(env: NodeJS.ProcessEnv = process.env) {
  const names = ["DEMO_ADMIN_PASSWORD", "DEMO_STORE_PASSWORD", "DEMO_INVENTORY_PASSWORD", "DEMO_SELLER_PASSWORD"] as const;
  const values = names.map((name) => {
    const value = env[name];
    if (!value || value.length < 16 || Buffer.byteLength(value, "utf8") > 72 || value.trim() !== value) {
      throw new Error(`${name}: configure una clave demo de al menos 16 caracteres y hasta 72 bytes UTF-8, sin espacios exteriores`);
    }
    return value;
  });
  return { admin: values[0], store: values[1], inventory: values[2], seller: values[3] };
}
