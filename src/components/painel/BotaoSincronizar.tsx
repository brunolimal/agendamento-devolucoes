"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import { sincronizarAgendamento } from "@/app/painel/actions/calendar";
import { ERRO_DE_CONEXAO } from "@/lib/mensagens-erro";

/** Botão "Sincronizar" das falhas de agenda (RN-14). */
export function BotaoSincronizar({ id }: { id: string }) {
  const router = useRouter();
  const [enviando, setEnviando] = useState(false);
  const [erro, setErro] = useState<string | null>(null);

  async function sincronizar() {
    setEnviando(true);
    setErro(null);
    const r = await sincronizarAgendamento(id).catch(() => ({ ok: false as const, erro: ERRO_DE_CONEXAO }));
    setEnviando(false);
    if (!r.ok) setErro(r.erro);
    router.refresh();
  }

  return (
    <span className="inline-flex flex-col items-start gap-1">
      <button
        type="button"
        onClick={() => void sincronizar()}
        disabled={enviando}
        className="rounded-lg border border-orange-300 bg-white px-3 py-1.5 text-sm font-semibold text-orange-900 disabled:opacity-50"
      >
        {enviando ? "Sincronizando..." : "Sincronizar"}
      </button>
      {erro && (
        <span role="alert" className="text-xs text-red-800">
          {erro}
        </span>
      )}
    </span>
  );
}
