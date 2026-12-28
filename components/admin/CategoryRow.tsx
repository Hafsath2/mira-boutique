"use client";

import { useState } from "react";
import { deleteCategory, renameCategory } from "@/app/admin/(panel)/categories/actions";

type Result = { error: string | null };

export default function CategoryRow({
  id,
  name,
  slug,
  count,
}: {
  id: string;
  name: string;
  slug: string;
  count: number;
}) {
  const [editing, setEditing] = useState(false);
  const [confirming, setConfirming] = useState(false);
  const [value, setValue] = useState(name);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function run(action: () => Promise<Result>, onOk?: () => void) {
    setError(null);
    setBusy(true);
    try {
      const res = await action();
      if (res.error) setError(res.error);
      else onOk?.();
    } catch {
      setError("Une erreur est survenue. Réessayez.");
    } finally {
      setBusy(false);
      setConfirming(false);
    }
  }

  return (
    <li className="flex flex-col gap-2 border-b border-[#EAD3DF] p-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        {editing ? (
          <form
            onSubmit={(e) => {
              e.preventDefault();
              run(() => renameCategory(id, value), () => setEditing(false));
            }}
            className="flex flex-wrap items-center gap-2"
          >
            <label htmlFor={`name-${id}`} className="sr-only">
              Nom de la catégorie
            </label>
            <input
              id={`name-${id}`}
              value={value}
              onChange={(e) => setValue(e.target.value)}
              maxLength={60}
              className="min-h-11 rounded-lg border-2 border-[#111111] px-3"
            />
            <button
              type="submit"
              disabled={busy}
              className="min-h-10 rounded-full bg-[#D6006F] px-4 text-sm font-semibold text-white disabled:opacity-40"
            >
              Enregistrer
            </button>
            <button
              type="button"
              onClick={() => {
                setEditing(false);
                setValue(name);
                setError(null);
              }}
              className="min-h-10 rounded-full border-2 border-[#111111] px-4 text-sm font-semibold"
            >
              Annuler
            </button>
          </form>
        ) : (
          <div>
            <strong>{name}</strong>
            <span className="ml-3 text-sm">
              {count} produit{count > 1 ? "s" : ""} · /categories/{slug}
            </span>
          </div>
        )}

        {!editing &&
          (confirming ? (
            <div role="group" aria-label={`Confirmer la suppression de ${name}`} className="flex flex-wrap items-center gap-2">
              <span className="text-sm font-medium">Supprimer « {name} » ?</span>
              <button
                type="button"
                disabled={busy}
                onClick={() => run(() => deleteCategory(id))}
                className="min-h-10 rounded-full bg-[#B00020] px-4 text-sm font-semibold text-white disabled:opacity-40"
              >
                {busy ? "Suppression…" : "Oui, supprimer"}
              </button>
              <button
                type="button"
                onClick={() => setConfirming(false)}
                className="min-h-10 rounded-full border-2 border-[#111111] px-4 text-sm font-semibold"
              >
                Annuler
              </button>
            </div>
          ) : (
            <div className="flex items-center gap-3">
              <button
                type="button"
                onClick={() => {
                  setError(null);
                  setEditing(true);
                }}
                className="font-semibold underline"
              >
                Renommer
              </button>
              <button
                type="button"
                onClick={() => {
                  setError(null);
                  setConfirming(true);
                }}
                className="font-semibold text-[#B00020] underline"
              >
                Supprimer
              </button>
            </div>
          ))}
      </div>

      {error && (
        <div role="alert" className="flex items-start justify-between gap-2 rounded-lg bg-[#FFE3F1] p-3 text-sm font-medium">
          <p>{error}</p>
          <button
            type="button"
            aria-label="Fermer le message"
            onClick={() => setError(null)}
            className="flex size-8 flex-none items-center justify-center rounded-full border-2 border-[#111111] font-bold"
          >
            ×
          </button>
        </div>
      )}
    </li>
  );
}
