"use server";

import { revalidatePath, updateTag } from "next/cache";
import { prisma } from "@/src/lib/prisma";
import { requireAdmin } from "@/lib/session";

export type ColorResult = {
  error: string | null;
  color?: { id: string; name: string; hex: string };
};

const HEX = /^#[0-9A-Fa-f]{6}$/;

function cleanName(value: string) {
  return value.trim().replace(/\s+/g, " ");
}

function check(name: string, hex: string): string | null {
  if (name.length < 2 || name.length > 40) return "Le nom doit faire entre 2 et 40 caractères.";
  if (!HEX.test(hex)) return "Choisissez une couleur valide.";
  return null;
}

export async function createColor(rawName: string, rawHex: string): Promise<ColorResult> {
  await requireAdmin();
  const name = cleanName(rawName);
  const hex = rawHex.trim().toUpperCase();
  const problem = check(name, hex);
  if (problem) return { error: problem };

  if (await prisma.color.findFirst({ where: { name } })) {
    return { error: "Une couleur du même nom existe déjà." };
  }

  try {
    const color = await prisma.color.create({
      data: { name, hex },
      select: { id: true, name: true, hex: true },
    });
    revalidatePath("/admin/couleurs");
    return { error: null, color };
  } catch {
    return { error: "Ajout impossible. Réessayez." };
  }
}

export async function updateColor(id: string, rawName: string, rawHex: string): Promise<ColorResult> {
  await requireAdmin();
  const name = cleanName(rawName);
  const hex = rawHex.trim().toUpperCase();
  const problem = check(name, hex);
  if (problem) return { error: problem };

  const same = await prisma.color.findFirst({ where: { name, NOT: { id } } });
  if (same) return { error: "Une autre couleur porte déjà ce nom." };

  try {
    await prisma.color.update({ where: { id }, data: { name, hex } });
    // La boutique lit encore le nom copié dans chaque variante : on le met à jour aussi.
    await prisma.variant.updateMany({ where: { colorId: id }, data: { color: name } });
  } catch {
    return { error: "Modification impossible. La couleur n’existe peut-être plus." };
  }

  updateTag("catalog");
  revalidatePath("/admin/couleurs");
  return { error: null };
}

export async function setColorActive(id: string, active: boolean): Promise<ColorResult> {
  await requireAdmin();
  try {
    await prisma.color.update({ where: { id }, data: { active } });
  } catch {
    return { error: "Modification impossible." };
  }
  revalidatePath("/admin/couleurs");
  return { error: null };
}

export async function deleteColor(id: string): Promise<ColorResult> {
  await requireAdmin();

  const used =
    (await prisma.variant.count({ where: { colorId: id } })) +
    (await prisma.lotAssortmentItem.count({ where: { colorId: id } }));
  if (used > 0) {
    return { error: "Cette couleur est utilisée par des produits. Désactivez-la plutôt." };
  }

  try {
    await prisma.color.delete({ where: { id } });
  } catch {
    return { error: "Suppression impossible." };
  }
  revalidatePath("/admin/couleurs");
  return { error: null };
}
