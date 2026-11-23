import Link from "next/link";
import type { Pendencias } from "@/lib/painel";
import { hrefPainel, type Filtro, type ParamsPainel } from "@/lib/painel-url";

interface Item {
  filtro: Filtro;
  rotulo: string;
  n: number;
  nota?: string;
  /** Classes de cor quando há pendência (n > 0). */
  tom: string;
}

/** Faixa de pendências do topo: cada contador filtra o painel; clicar de novo no ativo remove o filtro. */
export function FaixaPendencias({ p, pendencias: c }: { p: ParamsPainel; pendencias: Pendencias }) {
  const itens: Item[] = [
    {
      filtro: "aprovar",
      rotulo: "A aprovar",
      n: c.aprovar,
      nota: c.vencidos > 0 ? `${c.vencidos} com prazo vencido` : undefined,
      tom: c.vencidos > 0 ? "bg-red-50 text-red-900 ring-red-300" : "bg-yellow-50 text-yellow-900 ring-yellow-300",
    },
    { filtro: "alinhar", rotulo: "A alinhar", n: c.alinhar, tom: "bg-orange-50 text-orange-900 ring-orange-300" },
    { filtro: "lembretes", rotulo: "Lembretes a enviar", n: c.lembretes, tom: "bg-green-50 text-green-900 ring-green-300" },
    { filtro: "cancelamentos", rotulo: "Cancelamentos novos", n: c.cancelamentos, tom: "bg-red-50 text-red-900 ring-red-300" },
    // Etapa 8: calendar_sync = ERRO. Já conta; fica cinza enquanto não houver falhas.
    { filtro: "falhas", rotulo: "Falhas de agenda", n: c.falhas, tom: "bg-orange-50 text-orange-900 ring-orange-300" },
  ];

  return (
    <nav aria-label="Pendências" className="grid grid-cols-2 gap-2 sm:grid-cols-3 lg:grid-cols-5">
      {itens.map((i) => {
        const ativo = p.filtro === i.filtro;
        return (
          <Link
            key={i.filtro}
            href={ativo ? hrefPainel(p, { filtro: null, ag: null }) : hrefPainel(p, { filtro: i.filtro, q: null, status: null, ag: null })}
            aria-current={ativo ? "true" : undefined}
            className={`rounded-xl px-3 py-2 ring-1 ring-inset outline-none focus-visible:ring-2 focus-visible:ring-primaria ${
              i.n > 0 ? i.tom : "bg-white text-slate-600 ring-slate-200"
            } ${ativo ? "ring-2 ring-primaria" : "hover:brightness-95"}`}
          >
            <span className="block text-2xl font-bold leading-tight">{i.n}</span>
            <span className="block text-sm font-medium">{i.rotulo}</span>
            {i.nota && <span className="block text-xs font-semibold">{i.nota}</span>}
          </Link>
        );
      })}
    </nav>
  );
}
