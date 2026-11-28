"use client";

import { useActionState } from "react";
import {
  createProduct,
  type ProductFormState,
} from "@/app/admin/(panel)/produits/actions";

const initial: ProductFormState = { error: null };
const field =
  "min-h-12 w-full rounded-lg border-2 border-[#111111] bg-white px-3";
const label = "flex flex-col gap-1 font-medium";

export default function ProductForm({
  categories,
}: {
  categories: { id: string; name: string }[];
}) {
  const [state, formAction, pending] = useActionState(createProduct, initial);

  return (
    <form action={formAction} className="flex flex-col gap-5">
      <label className={label}>
        Nom du produit
        <input name="name" required maxLength={120} className={field} />
      </label>

      <label className={label}>
        Catégorie
        <select name="categoryId" required defaultValue="" className={field}>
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
          Prix (FCFA)
          <input
            name="price"
            type="number"
            inputMode="numeric"
            min={100}
            step={1}
            required
            className={field}
          />
        </label>
        <label className={label}>
          Poids en grammes (facultatif)
          <input
            name="weightGrams"
            type="number"
            inputMode="numeric"
            min={1}
            step={1}
            className={field}
          />
        </label>
      </div>

      <label className={label}>
        Description
        <textarea
          name="description"
          required
          rows={5}
          className="w-full rounded-lg border-2 border-[#111111] p-3"
        />
      </label>

      <fieldset className="flex flex-col gap-4 rounded-xl border border-[#EAD3DF] bg-white p-4">
        <legend className="px-2 font-semibold">Première variante</legend>
        <div className="grid gap-4 sm:grid-cols-3">
          <label className={label}>
            Taille (facultatif)
            <input name="size" maxLength={40} className={field} />
          </label>
          <label className={label}>
            Couleur (facultatif)
            <input name="color" maxLength={40} className={field} />
          </label>
          <label className={label}>
            Stock
            <input
              name="stock"
              type="number"
              inputMode="numeric"
              min={0}
              step={1}
              defaultValue={0}
              required
              className={field}
            />
          </label>
        </div>
      </fieldset>

      <label className="flex items-center gap-3 font-medium">
        <input
          name="active"
          type="checkbox"
          defaultChecked
          className="size-5"
        />
        Afficher ce produit sur le site
      </label>

      {state.error && (
        <p role="alert" className="rounded-lg bg-[#FFE3F1] p-3 font-medium">
          {state.error}
        </p>
      )}

      <button
        type="submit"
        disabled={pending}
        className="min-h-12 self-start rounded-full bg-[#D6006F] px-8 py-3 font-semibold text-white disabled:opacity-40"
      >
        {pending ? "Enregistrement…" : "Créer le produit"}
      </button>
    </form>
  );
}
