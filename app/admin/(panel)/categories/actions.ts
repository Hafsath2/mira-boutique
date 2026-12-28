"use server";

import { revalidatePath, updateTag } from "next/cache";
import { prisma } from "@/src/lib/prisma";
import { requireAdmin } from "@/lib/session";
import { slugify } from "@/lib/slug";

export type CategoryFormState = { error: string | null; saved: boolean };
export type RowResult = { error: string | null };

function cleanName(value: FormDataEntryValue | null) {
  return String(value ?? "").trim().replace(/\s+/g, " ");
}

function checkName(name: string): string | null {
  if (name.length < 2 || name.length > 60) return "Le nom doit faire entre 2 et 60 caractères.";
  if (!slugify(name)) return "Le nom doit contenir des lettres ou des chiffres.";
  return null;
}

function refresh() {
  updateTag("catalog");
  revalidatePath("/admin/categories");
}

export async function createCategory(
  _prev: CategoryFormState,
  formData: FormData
): Promise<CategoryFormState> {
  await requireAdmin();
  const name = cleanName(formData.get("name"));
  const problem = checkName(name);
  if (problem) return { error: problem, saved: false };

  const slug = slugify(name);
  if (await prisma.category.findUnique({ where: { slug } })) {
    return { error: "Une catégorie du même nom existe déjà.", saved: false };
  }

  await prisma.category.create({ data: { name, slug } });
  refresh();
  return { error: null, saved: true };
}

export async function renameCategory(id: string, rawName: string): Promise<RowResult> {
  await requireAdmin();
  const name = cleanName(rawName);
  const problem = checkName(name);
  if (problem) return { error: problem };

  try {
    await prisma.category.update({ where: { id }, data: { name } });
  } catch {
    return { error: "Modification impossible. La catégorie n’existe peut-être plus." };
  }
  refresh();
  return { error: null };
}

export async function deleteCategory(id: string): Promise<RowResult> {
  await requireAdmin();
  const count = await prisma.product.count({ where: { categoryId: id } });
  if (count > 0) {
    return {
      error: `Cette catégorie contient ${count} produit${count > 1 ? "s" : ""}. Supprimez-les d’abord.`,
    };
  }

  try {
    await prisma.category.delete({ where: { id } });
  } catch {
    return { error: "Suppression impossible." };
  }
  refresh();
  return { error: null };
}
