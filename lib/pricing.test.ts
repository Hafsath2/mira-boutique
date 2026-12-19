import { describe, expect, it } from "vitest";
import { priceLine, validateTiers } from "./pricing";

const tiers = [
  { minQty: 6, unitPrice: 2700 },
  { minQty: 12, unitPrice: 2400 },
];

describe("priceLine", () => {
  it("applique le prix détail sans gros", () => {
    expect(priceLine({ retailPrice: 3000, mode: "NONE" }, 5).total).toBe(15000);
  });

  it("paliers : prix détail sous le premier seuil", () => {
    const r = priceLine({ retailPrice: 3000, mode: "TIERS", tiers }, 5);
    expect(r.unitPrice).toBe(3000);
  });

  it("paliers : applique le seuil atteint, bornes comprises", () => {
    const rules = { retailPrice: 3000, mode: "TIERS", tiers } as const;
    expect(priceLine(rules, 6).unitPrice).toBe(2700);
    expect(priceLine(rules, 11).unitPrice).toBe(2700);
    expect(priceLine(rules, 12).unitPrice).toBe(2400);
    expect(priceLine(rules, 20).total).toBe(48000);
  });

  it("lots : toutes les pièces au prix du lot dès la taille du lot", () => {
    const rules = {
      retailPrice: 3000,
      mode: "LOTS",
      lot: { size: 12, price: 30000 },
    } as const;
    expect(priceLine(rules, 12).total).toBe(30000);
    expect(priceLine(rules, 14).total).toBe(35000);
  });

  it("lots : prix détail sous la taille du lot", () => {
    const rules = {
      retailPrice: 3000,
      mode: "LOTS",
      lot: { size: 12, price: 30000 },
    } as const;
    expect(priceLine(rules, 11).total).toBe(33000);
  });

  it("lots : arrondit le prix de la pièce à l'unité supérieure", () => {
    const rules = {
      retailPrice: 3000,
      mode: "LOTS",
      lot: { size: 12, price: 30001 },
    } as const;
    expect(priceLine(rules, 13).unitPrice).toBe(2501);
    expect(priceLine(rules, 13).total).toBe(32513);
  });

  it("refuse une quantité invalide", () => {
    expect(() => priceLine({ retailPrice: 3000, mode: "NONE" }, 0)).toThrow();
  });
});

describe("validateTiers", () => {
  it("accepte des paliers qui baissent", () => {
    expect(validateTiers(3000, tiers)).toBeNull();
  });

  it("refuse un palier plus cher que le précédent", () => {
    expect(
      validateTiers(3000, [{ minQty: 6, unitPrice: 3100 }]),
    ).not.toBeNull();
  });

  it("refuse des seuils qui ne croissent pas", () => {
    expect(
      validateTiers(3000, [
        { minQty: 12, unitPrice: 2400 },
        { minQty: 12, unitPrice: 2300 },
      ]),
    ).not.toBeNull();
  });
});
