import { requireAdmin } from "@/lib/session";
import { prisma } from "@/src/lib/prisma";
import CategoryForm from "@/components/admin/CategoryForm";
import CategoryRow from "@/components/admin/CategoryRow";

export const metadata = { title: "Catégories" };

export default async function CategoriesPage() {
  await requireAdmin();

  const categories = await prisma.category.findMany({
    orderBy: { name: "asc" },
    include: { _count: { select: { products: true } } },
  });

  return (
    <main className="flex max-w-3xl flex-col gap-6">
      <h1 className="font-serif text-4xl font-semibold">Catégories</h1>
      <CategoryForm />
      {categories.length === 0 ? (
        <p>Aucune catégorie pour le moment.</p>
      ) : (
        <ul className="rounded-xl border border-[#EAD3DF] bg-white">
          {categories.map((c) => (
            <CategoryRow key={c.id} id={c.id} name={c.name} slug={c.slug} count={c._count.products} />
          ))}
        </ul>
      )}
    </main>
  );
}
