import { NextResponse } from "next/server";
import { getAdminOrNull } from "@/lib/session";
import { detectImageType } from "@/lib/image-type";
import { saveProductImage } from "@/lib/storage";

const MAX_BYTES = 4 * 1024 * 1024; // 4 Mo (les photos sont déjà réduites par le navigateur)

export async function POST(request: Request) {
  const admin = await getAdminOrNull();
  if (!admin) return NextResponse.json({ error: "Non autorisé." }, { status: 401 });

  let form: FormData;
  try {
    form = await request.formData();
  } catch {
    return NextResponse.json({ error: "Envoi invalide." }, { status: 400 });
  }

  const file = form.get("file");
  if (!(file instanceof File)) {
    return NextResponse.json({ error: "Aucune photo reçue." }, { status: 400 });
  }
  if (file.size === 0 || file.size > MAX_BYTES) {
    return NextResponse.json({ error: "La photo doit faire moins de 4 Mo." }, { status: 413 });
  }

  const bytes = new Uint8Array(await file.arrayBuffer());
  const type = detectImageType(bytes);
  if (!type) {
    return NextResponse.json(
      { error: "Format non pris en charge. Utilisez JPEG, PNG ou WebP." },
      { status: 415 }
    );
  }

  try {
    const url = await saveProductImage(bytes, type);
    return NextResponse.json({ url });
  } catch (e) {
    console.error("upload", e);
    return NextResponse.json({ error: "Enregistrement de la photo impossible." }, { status: 500 });
  }
}
