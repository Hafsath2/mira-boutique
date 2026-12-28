import { requireAdmin } from "@/lib/session";
import { prisma } from "@/src/lib/prisma";
import ColorCreate from "@/components/admin/ColorCreate";
import ColorRow from "@/components/admin/ColorRow";

export const metadata = { title: "Couleurs" };

export default async function ColorsPage() {
  await requireAdmin();

  const colors = await prisma.color.findMany({
    orderBy: { name: "asc" },
    include: { _count: { select: { variants: true } } },
  });

  return (
    <main className="flex max-w-3xl flex-col gap-6">
      <h1 className="font-serif text-4xl font-semibold">Couleurs</h1>
      <p>La palette proposée à la création d’un produit. Une couleur désactivée n’apparaît plus dans la palette.</p>
      <ColorCreate />
      <ul className="rounded-xl border border-[#EAD3DF] bg-white">
        {colors.map((c) => (
          <ColorRow key={c.id} id={c.id} name={c.name} hex={c.hex} active={c.active} uses={c._count.variants} />
        ))}
      </ul>
    </main>
  );
}
