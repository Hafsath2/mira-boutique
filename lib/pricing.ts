export type PricingMode = "NONE" | "TIERS" | "LOTS";

export type PricingRules = {
  retailPrice: number; // prix détail, par pièce
  mode: PricingMode;
  tiers?: { minQty: number; unitPrice: number }[]; // mode TIERS
  lot?: { size: number; price: number }; // mode LOTS
};

export type LinePrice = { unitPrice: number; total: number; label: string };

export function priceLine(rules: PricingRules, qty: number): LinePrice {
  if (!Number.isInteger(qty) || qty < 1) throw new Error("Quantité invalide.");

  const retail: LinePrice = {
    unitPrice: rules.retailPrice,
    total: rules.retailPrice * qty,
    label: "Prix détail",
  };

  if (rules.mode === "TIERS" && rules.tiers && rules.tiers.length > 0) {
    // On prend le palier avec le plus grand seuil atteint par la quantité.
    const reached = rules.tiers
      .filter((t) => qty >= t.minQty)
      .sort((a, b) => b.minQty - a.minQty)[0];
    if (!reached) return retail;
    return {
      unitPrice: reached.unitPrice,
      total: reached.unitPrice * qty,
      label: `Prix à partir de ${reached.minQty} pièces`,
    };
  }

  if (rules.mode === "LOTS" && rules.lot && qty >= rules.lot.size) {
    // Toutes les pièces au prix du lot, total arrondi à l'unité supérieure.
    const total = Math.ceil((qty * rules.lot.price) / rules.lot.size);
    return {
      unitPrice: Math.ceil(total / qty),
      total,
      label: `Prix de lot (${rules.lot.size} pièces)`,
    };
  }

  return retail;
}

// Vérifie les paliers saisis dans l'admin : seuils croissants, prix qui baissent.
export function validateTiers(
  retailPrice: number,
  tiers: { minQty: number; unitPrice: number }[],
): string | null {
  const sorted = [...tiers].sort((a, b) => a.minQty - b.minQty);
  let previous = retailPrice;
  let previousQty = 1;
  for (const t of sorted) {
    if (!Number.isInteger(t.minQty) || t.minQty <= previousQty) {
      return "Les seuils de quantité doivent être croissants et supérieurs à 1.";
    }
    if (!Number.isInteger(t.unitPrice) || t.unitPrice >= previous) {
      return "Chaque palier doit être moins cher que le précédent.";
    }
    previous = t.unitPrice;
    previousQty = t.minQty;
  }
  return null;
}
