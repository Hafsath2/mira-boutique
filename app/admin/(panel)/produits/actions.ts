"use server";

import { redirect } from "next/navigation";
import { revalidatePath, updateTag } from "next/cache";
import { prisma } from "@/src/lib/prisma";
import { requireAdmin } from "@/lib/session";
import { slugify } from "@/lib/slug";

export type ProductFormState = { error: string | null };

function toInt(value: FormDataEntryValue | null): number | null {
  const s = String(value ?? "").trim();
  return /^\d+$/.test(s) ? Number(s) : null;
}

export async function createProduct(
  _prev: ProductFormState,
  formData: FormData,
): Promise<ProductFormState> {
  await requireAdmin();

  const name = String(formData.get("name") ?? "").trim();
  const categoryId = String(formData.get("categoryId") ?? "");
  const description = String(formData.get("description") ?? "").trim();
  const price = toInt(formData.get("price"));
  const weightRaw = String(formData.get("weightGrams") ?? "").trim();
  const weightGrams = weightRaw === "" ? null : toInt(weightRaw);
  const size = String(formData.get("size") ?? "").trim() || null;
  const color = String(formData.get("color") ?? "").trim() || null;
  const stock = toInt(formData.get("stock"));
  const active = formData.get("active") === "on";

  if (name.length < 2 || name.length > 120) {
    return { error: "Le nom doit faire entre 2 et 120 caractères." };
  }
  if (!categoryId) return { error: "Choisissez une catégorie." };
  if (description.length < 10) {
    return { error: "Ajoutez une description d’au moins 10 caractères." };
  }
  if (price === null || price < 100) {
    return { error: "Entrez un prix en FCFA (nombre entier, au moins 100)." };
  }
  if (weightRaw !== "" && (weightGrams === null || weightGrams < 1)) {
    return { error: "Le poids doit être un nombre entier de grammes." };
  }
  if (stock === null)
    return { error: "Entrez le stock (0 s’il n’y en a pas)." };

  const category = await prisma.category.findUnique({
    where: { id: categoryId },
  });
  if (!category) return { error: "Catégorie introuvable." };

  const base = slugify(name);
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
      name,
      slug,
      description,
      price,
      weightGrams,
      active,
      categoryId,
      variants: { create: [{ size, color, stock }] },
    },
  });

  updateTag("catalog");
  redirect("/admin/produits");
}

export type RowActionResult = { error: string | null };

export async function deleteProduct(
  productId: string,
): Promise<RowActionResult> {
  await requireAdmin();
  if (!productId) return { error: "Produit introuvable." };

  const ordered = await prisma.orderItem.count({
    where: { variant: { productId } },
  });
  if (ordered > 0) {
    return {
      error:
        "Ce produit a déjà été commandé : le supprimer casserait l’historique. Masquez-le plutôt.",
    };
  }

  try {
    await prisma.product.delete({ where: { id: productId } });
  } catch {
    return {
      error: "Suppression impossible. Le produit n’existe peut-être plus.",
    };
  }

  updateTag("catalog");
  revalidatePath("/admin/produits");
  return { error: null };
}

export async function setProductActive(
  productId: string,
  active: boolean,
): Promise<RowActionResult> {
  await requireAdmin();
  if (!productId) return { error: "Produit introuvable." };

  try {
    await prisma.product.update({
      where: { id: productId },
      data: { active },
    });
  } catch {
    return { error: "Modification impossible." };
  }

  updateTag("catalog");
  revalidatePath("/admin/produits");
  return { error: null };
}
