"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import Image from "next/image";
import { resizeImage } from "@/lib/resize-image";
import { createProductWithPricing } from "@/app/admin/(panel)/produits/create-action";
import { priceLine, type PricingRules } from "@/lib/pricing";
import { formatPrice } from "@/lib/site";
import ColorCreate from "./ColorCreate";

type Category = { id: string; name: string };
type PaletteColor = { id: string; name: string; hex: string };
type Mode = "NONE" | "TIERS" | "LOTS";

const field = "min-h-12 w-full rounded-lg border-2 border-[#111111] bg-white px-3";
const label = "flex flex-col gap-1 font-medium";
const small = "min-h-11 w-32 rounded-lg border-2 border-[#111111] bg-white px-3";
const card = "flex flex-col gap-4 rounded-xl border border-[#EAD3DF] bg-white p-4";

const MAX_PHOTOS = 8;

const toNum = (s: string): number | null => (/^\d+$/.test(s.trim()) ? Number(s.trim()) : null);

export default function ProductForm({
  categories,
  palette: initialPalette,
}: {
  categories: Category[];
  palette: PaletteColor[];
}) {
  const router = useRouter();
  const [palette, setPalette] = useState(initialPalette);

  const [name, setName] = useState("");
  const [categoryId, setCategoryId] = useState("");
  const [description, setDescription] = useState("");
  const [retailPrice, setRetailPrice] = useState("");
  const [weight, setWeight] = useState("");
  const [active, setActive] = useState(true);

  const [photos, setPhotos] = useState<string[]>([]);
  const [uploading, setUploading] = useState(false);
  const [photoError, setPhotoError] = useState<string | null>(null);

  const [selected, setSelected] = useState<{ colorId: string; stock: string }[]>([]);

  const [mode, setMode] = useState<Mode>("NONE");
  const [tiers, setTiers] = useState([{ minQty: "", unitPrice: "" }]);
  const [lotSize, setLotSize] = useState("");
  const [lotPrice, setLotPrice] = useState("");
  const [lotColorMode, setLotColorMode] = useState<"FREE" | "FIXED">("FREE");
  const [assortment, setAssortment] = useState<Record<string, string>>({});

  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const byId = new Map(palette.map((c) => [c.id, c]));

  function toggleColor(id: string) {
    setSelected((prev) =>
      prev.some((s) => s.colorId === id)
        ? prev.filter((s) => s.colorId !== id)
        : [...prev, { colorId: id, stock: "0" }]
    );
  }

  function setStock(id: string, value: string) {
    setSelected((prev) => prev.map((s) => (s.colorId === id ? { ...s, stock: value } : s)));
  }

  function setTier(index: number, patch: Partial<{ minQty: string; unitPrice: string }>) {
    setTiers((prev) => prev.map((t, i) => (i === index ? { ...t, ...patch } : t)));
  }

  async function onPickFiles(e: React.ChangeEvent<HTMLInputElement>) {
    const files = Array.from(e.target.files ?? []);
    e.target.value = "";
    if (files.length === 0) return;
    if (photos.length + files.length > MAX_PHOTOS) {
      setPhotoError(`Maximum ${MAX_PHOTOS} photos par produit.`);
      return;
    }

    setPhotoError(null);
    setUploading(true);
    for (const file of files) {
      try {
        const small = await resizeImage(file);
        const body = new FormData();
        body.append("file", small);
        const res = await fetch("/api/admin/upload", { method: "POST", body });
        const data = (await res.json().catch(() => ({}))) as { url?: string; error?: string };
        if (!res.ok || !data.url) {
          setPhotoError(data.error ?? "Envoi de la photo impossible.");
          continue;
        }
        const url = data.url;
        setPhotos((prev) => [...prev, url]);
      } catch (err) {
        setPhotoError(err instanceof Error ? err.message : "Envoi de la photo impossible.");
      }
    }
    setUploading(false);
  }

  function movePhoto(index: number, delta: -1 | 1) {
    setPhotos((prev) => {
      const target = index + delta;
      if (target < 0 || target >= prev.length) return prev;
      const next = [...prev];
      [next[index], next[target]] = [next[target], next[index]];
      return next;
    });
  }

  function removePhoto(index: number) {
    setPhotos((prev) => prev.filter((_, i) => i !== index));
  }

  // Règles de prix servant à l'aperçu (null tant que la saisie est incomplète).
  const rules: PricingRules | null = (() => {
    const retail = toNum(retailPrice);
    if (retail === null || retail < 1) return null;
    if (mode === "TIERS") {
      const valid = tiers
        .map((t) => ({ minQty: toNum(t.minQty), unitPrice: toNum(t.unitPrice) }))
        .filter(
          (t): t is { minQty: number; unitPrice: number } =>
            t.minQty !== null && t.unitPrice !== null && t.minQty > 1
        );
      return valid.length > 0 ? { retailPrice: retail, mode: "TIERS", tiers: valid } : null;
    }
    if (mode === "LOTS") {
      const size = toNum(lotSize);
      const price = toNum(lotPrice);
      if (size !== null && size >= 2 && price !== null && price > 0) {
        return { retailPrice: retail, mode: "LOTS", lot: { size, price } };
      }
    }
    return null;
  })();

  const previewQuantities: number[] = !rules
    ? []
    : rules.mode === "TIERS"
      ? [...new Set([1, ...(rules.tiers ?? []).map((t) => t.minQty)])].sort((a, b) => a - b)
      : [...new Set([1, Math.max(1, (rules.lot?.size ?? 2) - 1), rules.lot?.size ?? 2, (rules.lot?.size ?? 2) + 2])];

  const lotSizeNum = toNum(lotSize);
  const lotPriceNum = toNum(lotPrice);
  const assortmentTotal = selected.reduce(
    (sum, s) => sum + (toNum(assortment[s.colorId] ?? "") ?? 0),
    0
  );

  function buildPayload() {
    return {
      name,
      categoryId,
      description,
      retailPrice: toNum(retailPrice),
      weightGrams: weight.trim() === "" ? null : toNum(weight),
      active,
      images: photos,
      colors: selected.map((s) => ({ colorId: s.colorId, stock: toNum(s.stock) })),
      pricingMode: mode,
      tiers:
        mode === "TIERS"
          ? tiers.map((t) => ({ minQty: toNum(t.minQty), unitPrice: toNum(t.unitPrice) }))
          : [],
      lot:
        mode === "LOTS"
          ? {
              size: lotSizeNum,
              price: lotPriceNum,
              colorMode: lotColorMode,
              assortment:
                lotColorMode === "FIXED"
                  ? selected
                      .map((s) => ({ colorId: s.colorId, quantity: toNum(assortment[s.colorId] ?? "0") }))
                      .filter((a) => a.quantity !== 0)
                  : [],
            }
          : null,
    };
  }

  async function onSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setError(null);
    setBusy(true);
    try {
      const res = await createProductWithPricing(buildPayload());
      if (res.error) {
        setError(res.error);
      } else {
        router.push("/admin/produits");
        router.refresh();
      }
    } catch {
      setError("Une erreur est survenue. Réessayez.");
    } finally {
      setBusy(false);
    }
  }

  return (
    <form onSubmit={onSubmit} className="flex flex-col gap-6">
      <label className={label}>
        Nom du produit
        <input value={name} onChange={(e) => setName(e.target.value)} required maxLength={120} className={field} />
      </label>

      <label className={label}>
        Catégorie
        <select value={categoryId} onChange={(e) => setCategoryId(e.target.value)} required className={field}>
          <option value="" disabled>
            Choisissez une catégorie
          </option>
          {categories.map((c) => (
            <option key={c.id} value={c.id}>
              {c.name}
            </option>
          ))}
        </select>
      </label>

      <div className="grid gap-5 sm:grid-cols-2">
        <label className={label}>
          Prix détail, par pièce (FCFA)
          <input value={retailPrice} onChange={(e) => setRetailPrice(e.target.value)} inputMode="numeric" required className={field} />
        </label>
        <label className={label}>
          Poids en grammes (facultatif)
          <input value={weight} onChange={(e) => setWeight(e.target.value)} inputMode="numeric" className={field} />
        </label>
      </div>

      <label className={label}>
        Description
        <textarea value={description} onChange={(e) => setDescription(e.target.value)} required rows={4} className="w-full rounded-lg border-2 border-[#111111] p-3" />
      </label>

      <section className={card}>
        <h2 className="text-lg font-semibold">Photos</h2>
        <p className="text-sm">
          La première photo est la photo principale. Les photos sont réduites automatiquement avant l’envoi
          (JPEG, PNG ou WebP, {MAX_PHOTOS} au maximum).
        </p>
        <label className="inline-flex min-h-12 w-fit cursor-pointer items-center rounded-full border-2 border-[#111111] px-6 font-semibold focus-within:outline focus-within:outline-2 focus-within:outline-offset-2">
          {uploading ? "Envoi en cours…" : "Ajouter des photos"}
          <input
            type="file"
            accept="image/jpeg,image/png,image/webp"
            multiple
            disabled={uploading || photos.length >= MAX_PHOTOS}
            onChange={onPickFiles}
            className="sr-only"
          />
        </label>

        {photos.length > 0 && (
          <ul className="flex flex-wrap gap-4">
            {photos.map((url, i) => (
              <li key={url} className="flex w-28 flex-col gap-2">
                <div className="relative">
                  <Image
                    src={url}
                    alt={`Photo ${i + 1} du produit`}
                    width={112}
                    height={112}
                    unoptimized
                    className="size-28 rounded-lg border border-[#EAD3DF] object-cover"
                  />
                  {i === 0 && (
                    <span className="absolute left-1 top-1 rounded-full bg-[#D6006F] px-2 text-xs font-semibold text-white">
                      Principale
                    </span>
                  )}
                </div>
                <div className="flex items-center justify-between">
                  <button
                    type="button"
                    disabled={i === 0}
                    onClick={() => movePhoto(i, -1)}
                    aria-label={`Déplacer la photo ${i + 1} vers la gauche`}
                    className="size-9 rounded-lg border-2 border-[#111111] font-bold disabled:opacity-30"
                  >
                    ‹
                  </button>
                  <button type="button" onClick={() => removePhoto(i)} className="text-sm font-semibold underline">
                    Retirer
                  </button>
                  <button
                    type="button"
                    disabled={i === photos.length - 1}
                    onClick={() => movePhoto(i, 1)}
                    aria-label={`Déplacer la photo ${i + 1} vers la droite`}
                    className="size-9 rounded-lg border-2 border-[#111111] font-bold disabled:opacity-30"
                  >
                    ›
                  </button>
                </div>
              </li>
            ))}
          </ul>
        )}

        {photoError && (
          <p role="alert" className="rounded-lg bg-[#FFE3F1] p-3 text-sm font-medium">
            {photoError}
          </p>
        )}
      </section>

      <section className={card}>
        <h2 className="text-lg font-semibold">Couleurs et stock</h2>
        <p className="text-sm">Cliquez sur les couleurs disponibles, puis indiquez le stock de chacune.</p>
        <div role="group" aria-label="Palette de couleurs" className="grid grid-cols-2 gap-2 sm:grid-cols-3 lg:grid-cols-4">
          {palette.map((c) => {
            const on = selected.some((s) => s.colorId === c.id);
            return (
              <button
                key={c.id}
                type="button"
                aria-pressed={on}
                onClick={() => toggleColor(c.id)}
                className={`flex min-h-11 items-center gap-2 rounded-lg border-2 px-2 py-1 text-left text-sm font-medium ${
                  on ? "border-[#D6006F] bg-[#FFF7FB]" : "border-[#EAD3DF] bg-white"
                }`}
              >
                <span
                  aria-hidden="true"
                  className="size-6 flex-none rounded-full border border-[#111111]/40"
                  style={{ backgroundColor: c.hex }}
                />
                <span>{c.name}</span>
                {on && (
                  <span aria-hidden="true" className="ml-auto font-bold text-[#D6006F]">
                    ✓
                  </span>
                )}
              </button>
            );
          })}
        </div>

        <details className="rounded-lg border border-[#EAD3DF] p-3">
          <summary className="cursor-pointer font-semibold">Ma couleur n’est pas dans la palette</summary>
          <div className="mt-3">
            <ColorCreate
              onCreated={(c) => {
                setPalette((prev) => [...prev, c].sort((a, b) => a.name.localeCompare(b.name, "fr")));
                setSelected((prev) => [...prev, { colorId: c.id, stock: "0" }]);
              }}
            />
          </div>
        </details>

        {selected.length > 0 && (
          <ul className="flex flex-col gap-2 border-t border-[#EAD3DF] pt-4">
            {selected.map((s) => {
              const c = byId.get(s.colorId);
              return (
                <li key={s.colorId} className="flex flex-wrap items-center gap-3">
                  <span aria-hidden="true" className="size-6 rounded-full border border-[#111111]/40" style={{ backgroundColor: c?.hex }} />
                  <span className="min-w-28 font-medium">{c?.name}</span>
                  <label className="flex items-center gap-2 text-sm font-medium">
                    Stock
                    <input
                      value={s.stock}
                      onChange={(e) => setStock(s.colorId, e.target.value)}
                      inputMode="numeric"
                      aria-label={`Stock ${c?.name}`}
                      className={small}
                    />
                  </label>
                  <button type="button" onClick={() => toggleColor(s.colorId)} className="text-sm font-semibold underline">
                    Retirer
                  </button>
                </li>
              );
            })}
          </ul>
        )}
      </section>

      <fieldset className={card}>
        <legend className="px-2 text-lg font-semibold">Prix de gros</legend>
        <div className="flex flex-wrap gap-4">
          {(
            [
              ["NONE", "Aucun"],
              ["TIERS", "Par paliers"],
              ["LOTS", "Par lots"],
            ] as const
          ).map(([value, text]) => (
            <label key={value} className="flex items-center gap-2 font-medium">
              <input type="radio" name="mode" checked={mode === value} onChange={() => setMode(value)} className="size-5" />
              {text}
            </label>
          ))}
        </div>

        {mode === "TIERS" && (
          <div className="flex flex-col gap-3">
            <p className="text-sm">
              Chaque palier s’applique à partir de la quantité indiquée, toutes couleurs confondues. Le prix doit baisser d’un palier à l’autre.
            </p>
            {tiers.map((t, i) => (
              <div key={i} className="flex flex-wrap items-end gap-3">
                <label className="flex flex-col gap-1 text-sm font-medium">
                  À partir de (pièces)
                  <input value={t.minQty} onChange={(e) => setTier(i, { minQty: e.target.value })} inputMode="numeric" className={small} />
                </label>
                <label className="flex flex-col gap-1 text-sm font-medium">
                  Prix par pièce (FCFA)
                  <input value={t.unitPrice} onChange={(e) => setTier(i, { unitPrice: e.target.value })} inputMode="numeric" className={small} />
                </label>
                {tiers.length > 1 && (
                  <button
                    type="button"
                    onClick={() => setTiers((prev) => prev.filter((_, j) => j !== i))}
                    aria-label={`Retirer le palier ${i + 1}`}
                    className="min-h-11 text-sm font-semibold underline"
                  >
                    Retirer
                  </button>
                )}
              </div>
            ))}
            <button
              type="button"
              onClick={() => setTiers((prev) => [...prev, { minQty: "", unitPrice: "" }])}
              className="self-start font-semibold underline"
            >
              + Ajouter un palier
            </button>
          </div>
        )}

        {mode === "LOTS" && (
          <div className="flex flex-col gap-4">
            <p className="text-sm">
              À partir de la taille du lot, toutes les pièces commandées sont au prix du lot. En dessous, c’est le prix détail.
            </p>
            <div className="flex flex-wrap items-end gap-3">
              <label className="flex flex-col gap-1 text-sm font-medium">
                Taille du lot (pièces)
                <input value={lotSize} onChange={(e) => setLotSize(e.target.value)} inputMode="numeric" className={small} />
              </label>
              <label className="flex flex-col gap-1 text-sm font-medium">
                Prix du lot (FCFA)
                <input value={lotPrice} onChange={(e) => setLotPrice(e.target.value)} inputMode="numeric" className={small} />
              </label>
              {lotSizeNum && lotSizeNum >= 2 && lotPriceNum && (
                <p className="pb-2 text-sm font-medium">soit {formatPrice(Math.ceil(lotPriceNum / lotSizeNum))} la pièce</p>
              )}
            </div>

            <fieldset className="flex flex-col gap-2">
              <legend className="mb-1 text-sm font-semibold">Couleurs d’un lot</legend>
              <label className="flex items-center gap-2 font-medium">
                <input type="radio" name="lotColorMode" checked={lotColorMode === "FREE"} onChange={() => setLotColorMode("FREE")} className="size-5" />
                Choix libre : la cliente répartit les pièces entre les couleurs disponibles
              </label>
              <label className="flex items-center gap-2 font-medium">
                <input type="radio" name="lotColorMode" checked={lotColorMode === "FIXED"} onChange={() => setLotColorMode("FIXED")} className="size-5" />
                Assortiment fixé par moi
              </label>
            </fieldset>

            {lotColorMode === "FIXED" && (
              <div className="flex flex-col gap-2">
                {selected.length === 0 ? (
                  <p className="text-sm">Choisissez d’abord des couleurs plus haut.</p>
                ) : (
                  <>
                    {selected.map((s) => (
                      <label key={s.colorId} className="flex items-center gap-3 text-sm font-medium">
                        <span className="min-w-28">{byId.get(s.colorId)?.name}</span>
                        <input
                          value={assortment[s.colorId] ?? ""}
                          onChange={(e) => setAssortment((prev) => ({ ...prev, [s.colorId]: e.target.value }))}
                          inputMode="numeric"
                          aria-label={`Pièces ${byId.get(s.colorId)?.name} par lot`}
                          className={small}
                        />
                        pièces
                      </label>
                    ))}
                    <p role="status" className="text-sm font-semibold">
                      Total : {assortmentTotal} / {lotSizeNum ?? "?"} pièces
                    </p>
                  </>
                )}
              </div>
            )}
          </div>
        )}

        {rules && previewQuantities.length > 0 && (
          <div className="rounded-lg bg-[#FFF7FB] p-3">
            <p className="mb-2 text-sm font-semibold">Aperçu des prix</p>
            <ul className="flex flex-col gap-1 text-sm">
              {previewQuantities.map((q) => {
                const line = priceLine(rules, q);
                return (
                  <li key={q} className="flex justify-between gap-4">
                    <span>
                      {q} pièce{q > 1 ? "s" : ""}
                    </span>
                    <span>
                      {formatPrice(line.unitPrice)} la pièce, soit <strong>{formatPrice(line.total)}</strong>
                    </span>
                  </li>
                );
              })}
            </ul>
          </div>
        )}
      </fieldset>

      <label className="flex items-center gap-3 font-medium">
        <input type="checkbox" checked={active} onChange={(e) => setActive(e.target.checked)} className="size-5" />
        Afficher ce produit sur le site
      </label>

      {error && (
        <p role="alert" className="rounded-lg bg-[#FFE3F1] p-3 font-medium">
          {error}
        </p>
      )}

      <button
        type="submit"
        disabled={busy || uploading}
        className="min-h-12 self-start rounded-full bg-[#D6006F] px-8 py-3 font-semibold text-white disabled:opacity-40"
      >
        {busy ? "Enregistrement…" : "Créer le produit"}
      </button>
    </form>
  );
}
