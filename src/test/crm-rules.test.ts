import { describe, it, expect } from "vitest";
import {
  canUseCrm,
  entityRelation,
  belongsTo,
  brandStages,
  investorStages,
  safeCell,
} from "@/lib/crm/model";
import { importPayload } from "@/lib/crm/files";
import { brandFields } from "@/lib/crm/model";
describe("CRM access rules", () => {
  it("administrator and guest have the same complete access", () => {
    expect(canUseCrm(1, "admin")).toBe(true);
    expect(canUseCrm(2, "guest")).toBe(true);
  });
  it("does not authorize a third account or a missing authorization", () => {
    expect(canUseCrm(3, "admin")).toBe(false);
    expect(canUseCrm(undefined, "guest")).toBe(false);
  });
});
describe("CRM entity rules", () => {
  it("keeps the brand history separate from other brands and investors", () => {
    const r = { id: "conversation", ...entityRelation("brands", "brand-a") };
    expect(belongsTo(r, "brands", "brand-a")).toBe(true);
    expect(belongsTo(r, "brands", "brand-b")).toBe(false);
    expect(belongsTo(r, "investors", "brand-a")).toBe(false);
  });
  it("contains all 12 brand stages including commercial transfer", () => {
    expect(brandStages).toHaveLength(12);
    expect(brandStages).toContain("Modelo de franquicia terminado");
    expect(brandStages).toContain("Derivada al área de Ventas");
  });
  it("contains all 10 investor stages including negotiation and closure", () => {
    expect(investorStages).toHaveLength(10);
    expect(investorStages).toContain("Negociación");
    expect(investorStages).toContain("Cerrado");
  });
  it("requires a brand name on import and preserves zero branches", () => {
    expect(() =>
      importPayload({ Nombre: "" }, brandFields, { name: "Nombre" }, "Nueva candidata"),
    ).toThrow();
    const row = importPayload(
      { Nombre: "Franquicia de prueba", Sucursales: "0" },
      brandFields,
      { name: "Nombre", own_branches: "Sucursales" },
      "Nueva candidata",
    );
    expect(row["name"]).toBe("Franquicia de prueba");
    expect(row["own_branches"]).toBe(0);
  });
  it("does not export executable spreadsheet formulas", () => {
    expect(safeCell('=HYPERLINK("x")')).toBe('\'=HYPERLINK("x")');
    expect(safeCell("300 ARGENTINA")).toBe("300 ARGENTINA");
  });
});
