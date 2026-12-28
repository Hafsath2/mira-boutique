import { describe, expect, it } from "vitest";
import { parseProductInput } from "./product-input";

const base = {
  name: "Abaya brodée",
  categoryId: "cat1",
  description: "Une belle abaya brodée à la main.",
  retailPrice: 3000,
  weightGrams: 600,
  active: true,
  colors: [
    { colorId: "c1", stock: 5 },
    { colorId: "c2", stock: 3 },
    { colorId: "c3", stock: 0 },
  ],
  pricingMode: "NONE",
  tiers: [],
  lot: null,
};

const photo = "/uploads/products/123e4567-e89b-12d3-a456-426614174000.jpg";

describe("parseProductInput", () => {
  it("accepte un produit simple à la pièce", () => {
    expect(parseProductInput(base).ok).toBe(true);
  });

  it("refuse un produit sans couleur", () => {
    expect(parseProductInput({ ...base, colors: [] }).ok).toBe(false);
  });

  it("refuse une couleur choisie deux fois", () => {
    const colors = [{ colorId: "c1", stock: 1 }, { colorId: "c1", stock: 2 }];
    expect(parseProductInput({ ...base, colors }).ok).toBe(false);
  });

  it("accepte des paliers qui baissent", () => {
    const tiers = [{ minQty: 6, unitPrice: 2700 }, { minQty: 12, unitPrice: 2400 }];
    expect(parseProductInput({ ...base, pricingMode: "TIERS", tiers }).ok).toBe(true);
  });

  it("refuse un palier plus cher que le prix détail", () => {
    const tiers = [{ minQty: 6, unitPrice: 3200 }];
    expect(parseProductInput({ ...base, pricingMode: "TIERS", tiers }).ok).toBe(false);
  });

  it("accepte un lot à choix libre", () => {
    const lot = { size: 12, price: 30000, colorMode: "FREE", assortment: [] };
    expect(parseProductInput({ ...base, pricingMode: "LOTS", lot }).ok).toBe(true);
  });

  it("refuse un lot au prix aussi cher que l'achat à l'unité", () => {
    const lot = { size: 12, price: 36000, colorMode: "FREE", assortment: [] };
    expect(parseProductInput({ ...base, pricingMode: "LOTS", lot }).ok).toBe(false);
  });

  it("assortiment fixé : accepte 4 + 4 + 4 pour un lot de 12", () => {
    const assortment = [
      { colorId: "c1", quantity: 4 },
      { colorId: "c2", quantity: 4 },
      { colorId: "c3", quantity: 4 },
    ];
    const lot = { size: 12, price: 30000, colorMode: "FIXED", assortment };
    expect(parseProductInput({ ...base, pricingMode: "LOTS", lot }).ok).toBe(true);
  });

  it("assortiment fixé : refuse une composition qui ne fait pas la taille du lot", () => {
    const assortment = [{ colorId: "c1", quantity: 4 }, { colorId: "c2", quantity: 4 }];
    const lot = { size: 12, price: 30000, colorMode: "FIXED", assortment };
    expect(parseProductInput({ ...base, pricingMode: "LOTS", lot }).ok).toBe(false);
  });

  it("accepte une photo enregistrée par notre stockage", () => {
    expect(parseProductInput({ ...base, images: [photo] }).ok).toBe(true);
  });

  it("refuse une photo dont l'adresse vient d'ailleurs", () => {
    expect(parseProductInput({ ...base, images: ["https://exemple.com/a.jpg"] }).ok).toBe(false);
  });

  it("refuse plus de 8 photos", () => {
    expect(parseProductInput({ ...base, images: Array(9).fill(photo) }).ok).toBe(false);
  });
});
