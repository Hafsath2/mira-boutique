import Link from "next/link";
import { requireAdmin } from "@/lib/session";
import { prisma } from "@/src/lib/prisma";
import { formatPrice } from "@/lib/site";
import ProductRowActions from "@/components/admin/ProductRowActions";

export const metadata = { title: "Produits" };

export default async function ProductsPage() {
  await requireAdmin();

  const products = await prisma.product.findMany({
    orderBy: { createdAt: "desc" },
    include: { category: true, variants: { select: { stock: true } } },
  });

  return (
    <main className="flex flex-col gap-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <h1 className="font-serif text-4xl font-semibold">Produits</h1>
        <Link
          href="/admin/produits/nouveau"
          className="min-h-11 rounded-full bg-[#D6006F] px-6 py-3 font-semibold text-white"
        >
          Nouveau produit
        </Link>
      </div>

      {products.length === 0 ? (
        <p>Aucun produit pour le moment. Ajoutez le premier !</p>
      ) : (
        <div className="overflow-x-auto rounded-xl border border-[#EAD3DF] bg-white">
          <table className="w-full min-w-[820px] text-left">
            <thead>
              <tr className="border-b-2 border-[#111111]">
                <th scope="col" className="p-3">
                  Nom
                </th>
                <th scope="col" className="p-3">
                  Catégorie
                </th>
                <th scope="col" className="p-3">
                  Prix
                </th>
                <th scope="col" className="p-3">
                  Stock
                </th>
                <th scope="col" className="p-3">
                  Statut
                </th>
                <th scope="col" className="p-3">
                  <span className="sr-only">Actions</span>
                </th>
              </tr>
            </thead>
            <tbody>
              {products.map((p) => {
                const totalStock = p.variants.reduce(
                  (sum, v) => sum + v.stock,
                  0,
                );
                return (
                  <tr key={p.id} className="border-b border-[#EAD3DF]">
                    <td className="p-3 font-medium">{p.name}</td>
                    <td className="p-3">{p.category.name}</td>
                    <td className="p-3">{formatPrice(p.price)}</td>
                    <td className="p-3">{totalStock}</td>
                    <td className="p-3">
                      <span
                        className={`rounded-full px-3 py-1 text-sm font-semibold ${
                          p.active
                            ? "bg-[#E6F4EC] text-[#1F6B4F]"
                            : "bg-[#EAEAEA] text-[#111111]"
                        }`}
                      >
                        {p.active ? "Actif" : "Masqué"}
                      </span>
                    </td>
                    <td className="p-3">
                      <ProductRowActions
                        id={p.id}
                        name={p.name}
                        active={p.active}
                      />
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      )}
    </main>
  );
}
