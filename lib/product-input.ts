import { validateTiers } from "./pricing";
import { isProductImageUrl } from "./image-type";

export const MAX_IMAGES = 8;

export type ProductInput = {
  name: string;
  categoryId: string;
  description: string;
  retailPrice: number;
  weightGrams: number | null;
  active: boolean;
  images: string[];
  colors: { colorId: string; stock: number }[];
  pricingMode: "NONE" | "TIERS" | "LOTS";
  tiers: { minQty: number; unitPrice: number }[];
  lot: null | {
    size: number;
    price: number;
    colorMode: "FREE" | "FIXED";
    assortment: { colorId: string; quantity: number }[];
  };
};

export type ParseResult = { ok: true; value: ProductInput } | { ok: false; error: string };

const fail = (error: string): ParseResult => ({ ok: false, error });
const isInt = (v: unknown): v is number => typeof v === "number" && Number.isInteger(v);
const isStr = (v: unknown): v is string => typeof v === "string";

export function parseProductInput(raw: unknown): ParseResult {
  if (typeof raw !== "object" || raw === null) return fail("Formulaire invalide.");
  const r = raw as Record<string, unknown>;

  const rawName = r.name;
  const name = isStr(rawName) ? rawName.trim() : "";
  if (name.length < 2 || name.length > 120) {
    return fail("Le nom doit faire entre 2 et 120 caractères.");
  }

  const rawCategory = r.categoryId;
  const categoryId = isStr(rawCategory) ? rawCategory : "";
  if (!categoryId) return fail("Choisissez une catégorie.");

  const rawDescription = r.description;
  const description = isStr(rawDescription) ? rawDescription.trim() : "";
  if (description.length < 10) return fail("Ajoutez une description d’au moins 10 caractères.");

  const retailPrice = r.retailPrice;
  if (!isInt(retailPrice) || retailPrice < 100) {
    return fail("Entrez le prix détail en FCFA (nombre entier, au moins 100).");
  }

  let weightGrams: number | null = null;
  const rawWeight = r.weightGrams;
  if (rawWeight !== null && rawWeight !== undefined) {
    if (!isInt(rawWeight) || rawWeight < 1) {
      return fail("Le poids doit être un nombre entier de grammes.");
    }
    weightGrams = rawWeight;
  }

  const active = r.active === true;

  // Photos : seulement des adresses produites par notre propre stockage.
  const rawImages = r.images ?? [];
  if (!Array.isArray(rawImages) || rawImages.length > MAX_IMAGES) {
    return fail(`Maximum ${MAX_IMAGES} photos par produit.`);
  }
  const images: string[] = [];
  for (const u of rawImages) {
    if (!isStr(u) || !isProductImageUrl(u)) {
      return fail("Une photo n’est pas valide. Retirez-la puis renvoyez-la.");
    }
    images.push(u);
  }

  // Couleurs et stock par couleur
  const rawColors = r.colors;
  if (!Array.isArray(rawColors) || rawColors.length === 0) {
    return fail("Choisissez au moins une couleur.");
  }
  const colors: ProductInput["colors"] = [];
  for (const c of rawColors) {
    const item = (c ?? {}) as Record<string, unknown>;
    const colorId = item.colorId;
    const stock = item.stock;
    if (!isStr(colorId) || !colorId) return fail("Couleur invalide.");
    if (!isInt(stock) || stock < 0) {
      return fail("Le stock de chaque couleur doit être un nombre entier (0 ou plus).");
    }
    colors.push({ colorId, stock });
  }
  if (new Set(colors.map((c) => c.colorId)).size !== colors.length) {
    return fail("Une couleur est choisie deux fois.");
  }

  // Mode de prix
  const mode = r.pricingMode;
  if (mode !== "NONE" && mode !== "TIERS" && mode !== "LOTS") {
    return fail("Mode de prix invalide.");
  }

  const tiers: ProductInput["tiers"] = [];
  if (mode === "TIERS") {
    const rawTiers = r.tiers;
    if (!Array.isArray(rawTiers) || rawTiers.length === 0) return fail("Ajoutez au moins un palier.");
    for (const t of rawTiers) {
      const item = (t ?? {}) as Record<string, unknown>;
      const minQty = item.minQty;
      const unitPrice = item.unitPrice;
      if (!isInt(minQty) || !isInt(unitPrice)) {
        return fail("Chaque palier doit avoir une quantité et un prix (nombres entiers).");
      }
      tiers.push({ minQty, unitPrice });
    }
    const problem = validateTiers(retailPrice, tiers);
    if (problem) return fail(problem);
  }

  let lot: ProductInput["lot"] = null;
  if (mode === "LOTS") {
    const l = (r.lot ?? null) as Record<string, unknown> | null;
    if (!l) return fail("Renseignez la taille et le prix du lot.");

    const size = l.size;
    const price = l.price;
    if (!isInt(size) || size < 2) return fail("La taille du lot doit être d’au moins 2 pièces.");
    if (!isInt(price) || price < 100) return fail("Entrez le prix du lot en FCFA (nombre entier).");
    if (price >= retailPrice * size) {
      return fail("Le prix du lot doit être inférieur au prix détail multiplié par la taille du lot.");
    }

    const colorMode = l.colorMode === "FIXED" ? "FIXED" : "FREE";
    const assortment: { colorId: string; quantity: number }[] = [];

    if (colorMode === "FIXED") {
      const rawAssortment = l.assortment;
      if (!Array.isArray(rawAssortment) || rawAssortment.length === 0) {
        return fail("Composez le lot : indiquez combien de pièces de chaque couleur.");
      }
      const allowed = new Set(colors.map((c) => c.colorId));
      for (const a of rawAssortment) {
        const item = (a ?? {}) as Record<string, unknown>;
        const colorId = item.colorId;
        const quantity = item.quantity;
        if (!isStr(colorId) || !allowed.has(colorId) || !isInt(quantity) || quantity < 1) {
          return fail("La composition du lot contient une couleur ou une quantité invalide.");
        }
        assortment.push({ colorId, quantity });
      }
      if (new Set(assortment.map((a) => a.colorId)).size !== assortment.length) {
        return fail("Une couleur apparaît deux fois dans le lot.");
      }
      const total = assortment.reduce((sum, a) => sum + a.quantity, 0);
      if (total !== size) {
        return fail(`La composition fait ${total} pièces, mais le lot en contient ${size}.`);
      }
    }

    lot = { size, price, colorMode, assortment };
  }

  return {
    ok: true,
    value: {
      name,
      categoryId,
      description,
      retailPrice,
      weightGrams,
      active,
      images,
      colors,
      pricingMode: mode,
      tiers,
      lot,
    },
  };
}
