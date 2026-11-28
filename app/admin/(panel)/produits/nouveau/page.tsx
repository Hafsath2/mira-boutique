import Link from "next/link";
import { requireAdmin } from "@/lib/session";
import { prisma } from "@/src/lib/prisma";
import ProductForm from "@/components/admin/ProductForm";

export const metadata = { title: "Nouveau produit" };

export default async function NewProductPage() {
  await requireAdmin();

  const categories = await prisma.category.findMany({
    orderBy: { name: "asc" },
    select: { id: true, name: true },
  });

  return (
    <main className="flex max-w-2xl flex-col gap-6">
      <Link href="/admin/produits" className="text-sm font-semibold underline">
        ← Produits
      </Link>
      <h1 className="font-serif text-4xl font-semibold">Nouveau produit</h1>
      <ProductForm categories={categories} />
    </main>
  );
}
