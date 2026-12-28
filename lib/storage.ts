import { mkdir, writeFile } from "node:fs/promises";
import path from "node:path";
import { randomUUID } from "node:crypto";
import type { ImageType } from "./image-type";

// Stockage LOCAL : suffisant pour développer sur ton ordinateur.
// Un site hébergé sur Vercel ne peut pas garder de fichiers envoyés : avant la mise en ligne,
// on remplacera uniquement cette fonction par un envoi vers un stockage cloud.
export async function saveProductImage(bytes: Uint8Array, type: ImageType): Promise<string> {
  if (process.env.NODE_ENV === "production") {
    throw new Error("Stockage cloud non configuré (voir lib/storage.ts).");
  }

  const dir = path.join(process.cwd(), "public", "uploads", "products");
  await mkdir(dir, { recursive: true });

  const fileName = `${randomUUID()}.${type}`; // nom choisi par nous, jamais celui de l'utilisateur
  await writeFile(path.join(dir, fileName), bytes);
  return `/uploads/products/${fileName}`;
}
