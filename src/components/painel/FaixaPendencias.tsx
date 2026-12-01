import Link from "next/link";
import type { Pendencias } from "@/lib/painel";
import { hrefPainel, type Filtro, type ParamsPainel } from "@/lib/painel-url";

interface Item {
  filtro: Filtro;
  rotulo: string;
  n: number;
  nota?: string;
  /** Pílula em alerta (vermelho), só quando há prazo vencido. */
  alerta?: boolean;
}

/** Faixa de pendências: cada pílula filtra o painel; clicar de novo na ativa remove o filtro. */
export function FaixaPendencias({ p, pendencias: c }: { p: ParamsPainel; pendencias: Pendencias }) {
  const itens: Item[] = [
    { filtro: "aprovar", rotulo: "A aprovar", n: c.aprovar, nota: c.vencidos > 0 ? `${c.vencidos} com prazo vencido` : undefined, alerta: c.vencidos > 0 },
    { filtro: "alinhar", rotulo: "A alinhar", n: c.alinhar },
    { filtro: "lembretes", rotulo: "Lembretes a enviar", n: c.lembretes },
    { filtro: "cancelamentos", rotulo: "Cancelamentos novos", n: c.cancelamentos },
    // Etapa 8: calendar_sync = ERRO. Fica apagada enquanto não houver falhas.
    { filtro: "falhas", rotulo: "Falhas de agenda", n: c.falhas },
  ];

  return (
    <nav aria-label="Pendências" className="-mx-1 flex gap-2 overflow-x-auto px-1 py-1 sm:flex-wrap sm:overflow-visible">
      {itens.map((i) => {
        const ativo = p.filtro === i.filtro;
        const tom = ativo
          ? "border-primaria bg-primaria/10 text-slate-900"
          : i.alerta
            ? "border-red-300 bg-red-50 text-red-900 hover:bg-red-100"
            : i.n === 0
              ? "border-slate-200 bg-white text-slate-500 hover:bg-slate-50"
              : "border-slate-300 bg-white text-slate-800 hover:bg-slate-50";
        return (
          <Link
            key={i.filtro}
            href={ativo ? hrefPainel(p, { filtro: null, ag: null }) : hrefPainel(p, { filtro: i.filtro, q: null, status: null, ag: null })}
            scroll={false}
            aria-current={ativo ? "true" : undefined}
            className={`inline-flex shrink-0 items-center gap-2 whitespace-nowrap rounded-full border px-3.5 py-1.5 text-sm font-medium outline-none focus-visible:ring-2 focus-visible:ring-primaria ${tom}`}
          >
            <b className={`text-base tabular-nums ${i.n === 0 && !ativo ? "font-semibold" : "font-bold"}`}>{i.n}</b>
            <span>{i.rotulo}</span>
            {i.nota && <span className="text-xs font-semibold">· {i.nota}</span>}
          </Link>
        );
      })}
    </nav>
  );
}
