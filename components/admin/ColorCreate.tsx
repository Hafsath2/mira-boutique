"use client";

import { useState } from "react";
import { createColor } from "@/app/admin/(panel)/couleurs/actions";

type NewColor = { id: string; name: string; hex: string };

export default function ColorCreate({ onCreated }: { onCreated?: (color: NewColor) => void }) {
  const [name, setName] = useState("");
  const [hex, setHex] = useState("#D6006F");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [saved, setSaved] = useState<string | null>(null);

  async function submit() {
    setError(null);
    setSaved(null);
    setBusy(true);
    try {
      const res = await createColor(name, hex);
      if (res.error || !res.color) {
        setError(res.error ?? "Ajout impossible.");
      } else {
        setSaved(res.color.name);
        setName("");
        onCreated?.(res.color);
      }
    } catch {
      setError("Une erreur est survenue. Réessayez.");
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="flex flex-col gap-3 rounded-xl border border-[#EAD3DF] bg-white p-4">
      <div className="flex flex-wrap items-end gap-3">
        <label className="flex flex-col gap-1 text-sm font-medium">
          Teinte
          <input
            type="color"
            value={hex}
            onChange={(e) => setHex(e.target.value)}
            className="size-12 cursor-pointer rounded-lg border-2 border-[#111111] bg-white p-1"
          />
        </label>
        <label className="flex flex-1 flex-col gap-1 text-sm font-medium">
          Nom de la couleur
          <input
            value={name}
            onChange={(e) => setName(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === "Enter") {
                e.preventDefault();
                submit();
              }
            }}
            maxLength={40}
            className="min-h-12 w-full rounded-lg border-2 border-[#111111] bg-white px-3"
          />
        </label>
        <button
          type="button"
          disabled={busy}
          onClick={submit}
          className="min-h-12 rounded-full bg-[#D6006F] px-6 font-semibold text-white disabled:opacity-40"
        >
          {busy ? "Ajout…" : "Ajouter la couleur"}
        </button>
      </div>
      {error && (
        <p role="alert" className="rounded-lg bg-[#FFE3F1] p-3 text-sm font-medium">
          {error}
        </p>
      )}
      {saved && !error && (
        <p role="status" className="text-sm font-medium">
          « {saved} » ajoutée ✓
        </p>
      )}
    </div>
  );
}
