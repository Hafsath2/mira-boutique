"use client";

import { useState } from "react";
import Link from "next/link";
import {
  deleteProduct,
  setProductActive,
} from "@/app/admin/(panel)/produits/actions";

type Result = { error: string | null };

export default function ProductRowActions({
  id,
  name,
  active,
}: {
  id: string;
  name: string;
  active: boolean;
}) {
  const [busy, setBusy] = useState(false);
  const [confirming, setConfirming] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [offerHide, setOfferHide] = useState(false);

  async function run(action: () => Promise<Result>, offerHideOnError = false) {
    setError(null);
    setOfferHide(false);
    setBusy(true);
    try {
      const res = await action();
      if (res.error) {
        setError(res.error);
        setOfferHide(offerHideOnError);
      }
    } catch {
      setError("Une erreur est survenue. Réessayez.");
    } finally {
      setBusy(false);
      setConfirming(false);
    }
  }

  return (
    <div className="flex flex-col items-end gap-2">
      {confirming ? (
        <div
          role="group"
          aria-label={`Confirmer la suppression de ${name}`}
          className="flex flex-wrap items-center justify-end gap-2"
        >
          <span className="text-sm font-medium">
            Supprimer « {name} » définitivement ?
          </span>
          <button
            type="button"
            disabled={busy}
            onClick={() => run(() => deleteProduct(id), true)}
            className="min-h-10 rounded-full bg-[#B00020] px-4 text-sm font-semibold text-white disabled:opacity-40"
          >
            {busy ? "Suppression…" : "Oui, supprimer"}
          </button>
          <button
            type="button"
            disabled={busy}
            onClick={() => setConfirming(false)}
            className="min-h-10 rounded-full border-2 border-[#111111] px-4 text-sm font-semibold"
          >
            Annuler
          </button>
        </div>
      ) : (
        <div className="flex flex-wrap items-center justify-end gap-3">
          <Link
            href={`/admin/produits/${id}`}
            className="font-semibold underline"
          >
            Modifier
          </Link>
          <button
            type="button"
            disabled={busy}
            onClick={() => run(() => setProductActive(id, !active))}
            className="font-semibold underline disabled:opacity-40"
          >
            {active ? "Masquer" : "Afficher"}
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
      )}

      {error && (
        <div
          role="alert"
          className="flex max-w-xs flex-col gap-2 rounded-lg bg-[#FFE3F1] p-3 text-sm font-medium"
        >
          <div className="flex items-start justify-between gap-2">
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
          {offerHide && active && (
            <button
              type="button"
              disabled={busy}
              onClick={() => run(() => setProductActive(id, false))}
              className="min-h-10 self-start rounded-full bg-[#111111] px-4 font-semibold text-white disabled:opacity-40"
            >
              Masquer ce produit
            </button>
          )}
        </div>
      )}
    </div>
  );
}
