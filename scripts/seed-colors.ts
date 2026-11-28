import "dotenv/config";
import { PrismaMariaDb } from "@prisma/adapter-mariadb";
import { PrismaClient } from "../generated/prisma/client";

const prisma = new PrismaClient({
  adapter: new PrismaMariaDb(process.env.DATABASE_URL!),
});

const colors = [
  { name: "Noir", hex: "#111111" },
  { name: "Blanc", hex: "#FFFFFF" },
  { name: "Blanc cassé", hex: "#F5F0E6" },
  { name: "Crème", hex: "#F3E5C8" },
  { name: "Beige", hex: "#D9C7AA" },
  { name: "Sable", hex: "#C2A878" },
  { name: "Camel", hex: "#B98B53" },
  { name: "Marron", hex: "#6B4226" },
  { name: "Chocolat", hex: "#3E2418" },
  { name: "Taupe", hex: "#8B7B6E" },
  { name: "Nude", hex: "#E3B9A0" },
  { name: "Terracotta", hex: "#C0634B" },
  { name: "Rouille", hex: "#A8432A" },
  { name: "Bordeaux", hex: "#6D1A2B" },
  { name: "Rouge", hex: "#C1121F" },
  { name: "Corail", hex: "#F06A5A" },
  { name: "Orange", hex: "#E8731A" },
  { name: "Moutarde", hex: "#D9A404" },
  { name: "Jaune", hex: "#F2C81B" },
  { name: "Champagne", hex: "#EBD9B4" },
  { name: "Doré", hex: "#C9A227" },
  { name: "Kaki", hex: "#7A7544" },
  { name: "Vert olive", hex: "#6B6B2B" },
  { name: "Vert sapin", hex: "#1F4D36" },
  { name: "Vert émeraude", hex: "#0E7A5B" },
  { name: "Vert menthe", hex: "#A8D5BA" },
  { name: "Turquoise", hex: "#1CA7A1" },
  { name: "Bleu ciel", hex: "#8EC5E8" },
  { name: "Bleu", hex: "#2A5CAA" },
  { name: "Bleu roi", hex: "#1F3FBF" },
  { name: "Bleu marine", hex: "#14213D" },
  { name: "Bleu nuit", hex: "#0B1B3A" },
  { name: "Lavande", hex: "#B9A7D6" },
  { name: "Mauve", hex: "#9A6FB0" },
  { name: "Violet", hex: "#6A3E9A" },
  { name: "Prune", hex: "#5B2A4E" },
  { name: "Rose poudré", hex: "#F2C6CF" },
  { name: "Vieux rose", hex: "#C08497" },
  { name: "Rose", hex: "#E78FB3" },
  { name: "Fuchsia", hex: "#D6006F" },
  { name: "Gris clair", hex: "#C9C9C9" },
  { name: "Gris", hex: "#8A8A8A" },
  { name: "Anthracite", hex: "#3A3A3C" },
  { name: "Argent", hex: "#BFC1C2" },
];

async function main() {
  for (const c of colors) {
    await prisma.color.upsert({
      where: { name: c.name },
      update: { hex: c.hex },
      create: c,
    });
  }

  // Rattache les anciennes variantes (couleur écrite à la main) à la palette.
  const variants = await prisma.variant.findMany({
    where: { colorId: null, color: { not: null } },
  });
  for (const v of variants) {
    const match = await prisma.color.findFirst({ where: { name: v.color! } });
    if (match) {
      await prisma.variant.update({
        where: { id: v.id },
        data: { colorId: match.id },
      });
    }
  }
  console.log(
    `${colors.length} couleurs prêtes, ${variants.length} variantes examinées.`,
  );
}

main().finally(() => prisma.$disconnect());
