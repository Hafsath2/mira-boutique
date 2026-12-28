"use client";

import { useActionState } from "react";
import { createCategory, type CategoryFormState } from "@/app/admin/(panel)/categories/actions";

const initial: CategoryFormState = { error: null, saved: false };

export default function CategoryForm() {
  const [state, formAction, pending] = useActionState(createCategory, initial);

  return (
    <form
      action={formAction}
      className="flex flex-col gap-3 rounded-xl border border-[#EAD3DF] bg-white p-4 sm:flex-row sm:flex-wrap sm:items-end"
    >
      <label className="flex flex-1 flex-col gap-1 font-medium">
        Nouvelle catégorie
        <input
          name="name"
          required
          minLength={2}
          maxLength={60}
          className="min-h-12 w-full rounded-lg border-2 border-[#111111] bg-white px-3"
        />
      </label>
      <button
        type="submit"
        disabled={pending}
        className="min-h-12 rounded-full bg-[#D6006F] px-6 font-semibold text-white disabled:opacity-40"
      >
        {pending ? "Ajout…" : "Ajouter"}
      </button>
      {state.error && (
        <p role="alert" className="rounded-lg bg-[#FFE3F1] p-3 font-medium sm:basis-full">
          {state.error}
        </p>
      )}
      {state.saved && !state.error && (
        <p role="status" className="font-medium sm:basis-full">
          Catégorie ajoutée ✓
        </p>
      )}
    </form>
  );
}
