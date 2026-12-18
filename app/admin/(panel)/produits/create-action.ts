"use server";

import { redirect } from "next/navigation";
import { updateTag } from "next/cache";
import { prisma } from "@/src/lib/prisma";
import { requireAdmin } from "@/lib/session";
import { slugify } from "@/lib/slug";
import { parseProductInput } from "@/lib/product-input";

export type CreateResult = { error: string | null };

export async function createProductWithPricing(
  input: unknown,
): Promise<CreateResult> {
  await requireAdmin();

  const parsed = parseProductInput(input);
  if (!parsed.ok) return { error: parsed.error };
  const p = parsed.value;

  const category = await prisma.category.findUnique({
    where: { id: p.categoryId },
  });
  if (!category) return { error: "Catégorie introuvable." };

  const palette = await prisma.color.findMany({
    where: { id: { in: p.colors.map((c) => c.colorId) }, active: true },
  });
  if (palette.length !== p.colors.length) {
    return { error: "Une des couleurs choisies n’existe plus." };
  }
  const colorName = new Map(palette.map((c) => [c.id, c.name]));

  const base = slugify(p.name);
  if (!base)
    return { error: "Le nom doit contenir des lettres ou des chiffres." };
  let slug = base;
  let n = 2;
  while (await prisma.product.findUnique({ where: { slug } })) {
    slug = `${base}-${n}`;
    n += 1;
  }

  await prisma.product.create({
    data: {
      name: p.name,
      slug,
      description: p.description,
      price: p.retailPrice,
      weightGrams: p.weightGrams,
      active: p.active,
      categoryId: p.categoryId,
      pricingMode: p.pricingMode,
      lotSize: p.lot?.size ?? null,
      lotPrice: p.lot?.price ?? null,
      lotColorMode: p.lot?.colorMode ?? "FREE",
      variants: {
        create: p.colors.map((c) => ({
          colorId: c.colorId,
          color: colorName.get(c.colorId) ?? null,
          stock: c.stock,
        })),
      },
      tiers: {
        create: p.tiers.map((t) => ({
          minQty: t.minQty,
          unitPrice: t.unitPrice,
        })),
      },
      lotAssortment: {
        create: (p.lot?.assortment ?? []).map((a) => ({
          colorId: a.colorId,
          quantity: a.quantity,
        })),
      },
    },
  });

  updateTag("catalog");
  redirect("/admin/produits");
}
