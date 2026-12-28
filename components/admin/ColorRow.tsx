"use client";

import { useState } from "react";
import { deleteColor, setColorActive, updateColor } from "@/app/admin/(panel)/couleurs/actions";

type Result = { error: string | null };

export default function ColorRow({
  id,
  name,
  hex,
  active,
  uses,
}: {
  id: string;
  name: string;
  hex: string;
  active: boolean;
  uses: number;
}) {
  const [editing, setEditing] = useState(false);
  const [confirming, setConfirming] = useState(false);
  const [nameValue, setNameValue] = useState(name);
  const [hexValue, setHexValue] = useState(hex);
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
          <div className="flex flex-wrap items-center gap-2">
            <input
              type="color"
              value={hexValue}
              onChange={(e) => setHexValue(e.target.value)}
              aria-label="Teinte"
              className="size-11 cursor-pointer rounded-lg border-2 border-[#111111] bg-white p-1"
            />
            <input
              value={nameValue}
              onChange={(e) => setNameValue(e.target.value)}
              aria-label="Nom de la couleur"
              maxLength={40}
              className="min-h-11 rounded-lg border-2 border-[#111111] px-3"
            />
            <button
              type="button"
              disabled={busy}
              onClick={() => run(() => updateColor(id, nameValue, hexValue), () => setEditing(false))}
              className="min-h-10 rounded-full bg-[#D6006F] px-4 text-sm font-semibold text-white disabled:opacity-40"
            >
              Enregistrer
            </button>
            <button
              type="button"
              onClick={() => {
                setEditing(false);
                setNameValue(name);
                setHexValue(hex);
                setError(null);
              }}
              className="min-h-10 rounded-full border-2 border-[#111111] px-4 text-sm font-semibold"
            >
              Annuler
            </button>
          </div>
        ) : (
          <div className="flex flex-wrap items-center gap-3">
            <span
              aria-hidden="true"
              className="size-8 rounded-full border border-[#111111]/40"
              style={{ backgroundColor: hex }}
            />
            <strong>{name}</strong>
            <span className="text-sm">
              {hex} · {uses} variante{uses > 1 ? "s" : ""}
              {!active && " · désactivée"}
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
                onClick={() => run(() => deleteColor(id))}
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
            <div className="flex flex-wrap items-center gap-3">
              <button
                type="button"
                onClick={() => {
                  setError(null);
                  setEditing(true);
                }}
                className="font-semibold underline"
              >
                Modifier
              </button>
              <button
                type="button"
                disabled={busy}
                onClick={() => run(() => setColorActive(id, !active))}
                className="font-semibold underline disabled:opacity-40"
              >
                {active ? "Désactiver" : "Activer"}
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
