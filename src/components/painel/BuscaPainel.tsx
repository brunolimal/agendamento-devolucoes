"use client";

import { usePathname, useSearchParams } from "next/navigation";
import { ROTULO_STATUS } from "@/components/ui/StatusBadge";
import type { Status } from "@/lib/regras";

const campo =
  "rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm outline-none focus:border-primaria focus:ring-2 focus:ring-primaria/30";

/** Busca no topo (nome, empresa, protocolo, contrato) com seletor de status. Funciona por GET, sem JS. */
export function BuscaPainel() {
  const params = useSearchParams();
  const naTela = usePathname() === "/painel";
  const q = naTela ? (params.get("q") ?? "") : "";
  const status = naTela ? (params.get("status") ?? "") : "";

  return (
    <form key={`${q}|${status}`} action="/painel" method="get" role="search" className="order-last flex w-full min-w-0 gap-2 sm:order-none sm:w-auto sm:max-w-xl sm:flex-1">
      <input
        type="search"
        name="q"
        defaultValue={q}
        maxLength={100}
        placeholder="Buscar nome, empresa, protocolo..."
        aria-label="Buscar agendamentos"
        className={`${campo} min-w-0 flex-1`}
      />
      <select name="status" defaultValue={status} aria-label="Status" className={`${campo} hidden sm:block`}>
        <option value="">Todos os status</option>
        {(Object.keys(ROTULO_STATUS) as Status[]).map((s) => (
          <option key={s} value={s}>
            {ROTULO_STATUS[s]}
          </option>
        ))}
      </select>
      <button type="submit" className="rounded-lg bg-primaria px-4 py-2 text-sm font-semibold text-white">
        Buscar
      </button>
    </form>
  );
}
