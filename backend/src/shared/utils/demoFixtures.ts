/** Intentionally fictitious contacts. No real phone numbers or tax identifiers. */
const label = (index: number) => String(index + 1).padStart(2, "0");

export const suppliersSeed = Array.from({ length: 8 }, (_, index) => ({
  name: `Proveedor demo ${label(index)}`, nit: null, phone: null,
}));

export const customersSeed = Array.from({ length: 15 }, (_, index) => ({
  name: `Cliente demo ${label(index)}`, nit: null, phone: null,
}));

export const importersSeed = Array.from({ length: 10 }, (_, index) => ({
  name: `Importadora demo ${label(index)}`, phone: null,
  email: `importadora${label(index)}@demo.example.invalid`,
  city: "Ciudad de demostracion", description: "Empresa ficticia para demostracion local",
}));
