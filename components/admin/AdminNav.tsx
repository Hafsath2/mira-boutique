"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";

const items = [
  { href: "/admin", label: "Tableau de bord", exact: true },
  { href: "/admin/produits", label: "Produits", exact: false },
  { href: "/admin/categories", label: "Catégories", exact: false },
  { href: "/admin/couleurs", label: "Couleurs", exact: false },
];
const soon = ["Commandes", "Échéances", "Livraison"];

export default function AdminNav() {
  const pathname = usePathname();

  return (
    <nav className="flex flex-col gap-1">
      {items.map((i) => {
        const active = i.exact ? pathname === i.href : pathname.startsWith(i.href);
        return (
          <Link
            key={i.href}
            href={i.href}
            aria-current={active ? "page" : undefined}
            className={`rounded-lg px-3 py-3 font-medium ${active ? "bg-[#D6006F]" : "hover:bg-white/10"}`}
          >
            {i.label}
          </Link>
        );
      })}
      {soon.map((label) => (
        <span key={label} className="px-3 py-3 opacity-50">
          {label} (bientôt)
        </span>
      ))}
    </nav>
  );
}
