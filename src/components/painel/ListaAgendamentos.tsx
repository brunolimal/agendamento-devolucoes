import Link from "next/link";
import { marcarVisto } from "@/app/painel/actions/agendamentos";
import { formatarData, formatarDiaSemana, formatarHora } from "@/lib/datas";
import { LIMITE_LISTA, type LinhaLembrete } from "@/lib/painel";
import type { Regras } from "@/lib/config";
import { classificarPrazo, prazoDecisao } from "@/lib/regras";
import { hrefPainel, type ParamsPainel } from "@/lib/painel-url";
import { BotaoLembrete } from "./BotaoLembrete";
import { BotaoSincronizar } from "./BotaoSincronizar";
import { corDaBarra, seloDoCartao } from "./estilo";
import { SeloPrazo } from "./SeloPrazo";

const TITULO: Record<string, string> = {
  aprovar: "A aprovar",
  alinhar: "A alinhar",
  lembretes: "Lembretes a enviar",
  cancelamentos: "Cancelamentos não vistos",
  falhas: "Falhas de agenda",
};

function descricao(p: ParamsPainel): string | null {
  if (p.filtro) return `Filtro: ${TITULO[p.filtro]}`;
  if (p.q || p.status) return "Resultado da busca";
  return null;
}

/** Visão Lista: serve ao filtro das pendências, à busca e à lista a partir de uma data. */
export function ListaAgendamentos({ p, linhas, hoje, regras }: { p: ParamsPainel; linhas: LinhaLembrete[]; hoje: string; regras: Regras }) {
  const titulo = descricao(p);
  const sair = hrefPainel(p, { filtro: null, q: null, status: null, ag: null, avisar: null });

  return (
    <section className="space-y-3" aria-label="Lista de agendamentos">
      {titulo && (
        <div className="flex flex-wrap items-center gap-2">
          <span className="rounded-full bg-primaria/10 px-3 py-1 text-sm font-semibold text-primaria">
            {titulo}
            {p.q ? ` · "${p.q}"` : ""}
            {p.status && !p.filtro ? ` · ${p.status.toLowerCase().replace("_", " ")}` : ""}
          </span>
          <Link href={sair} replace scroll={false} className="text-sm font-medium text-slate-600 underline">
            Limpar ✕
          </Link>
        </div>
      )}
      <p className="text-sm text-slate-500">
        {linhas.length >= LIMITE_LISTA ? `Mostrando os ${LIMITE_LISTA} primeiros. Refine a busca.` : `${linhas.length} resultado(s)`}
      </p>
      {linhas.length === 0 && <p className="rounded-xl bg-white p-4 text-slate-600 ring-1 ring-slate-200">Nada por aqui.</p>}
      <ul className="space-y-2">
        {linhas.map(({ ag, janela, enviada }) => (
          <li
            key={ag.id}
            className={`relative flex flex-wrap items-center gap-3 overflow-hidden rounded-lg bg-white py-2.5 pl-5 pr-3 shadow-sm ring-1 ${p.ag === ag.id ? "ring-2 ring-primaria" : "ring-slate-200"}`}
          >
            <span aria-hidden className={`absolute inset-y-0 left-0 w-1.5 ${corDaBarra(ag)}`} />
            <Link
              href={hrefPainel(p, { ag: ag.id, avisar: null })}
              replace
              scroll={false}
              className="min-w-0 flex-1 rounded outline-none focus-visible:ring-2 focus-visible:ring-primaria"
            >
              <span className="font-semibold">{ag.empresa}</span>
              <span className="text-slate-500"> · {ag.porteCodigo}</span>
              <span className="block text-sm text-slate-600">
                {formatarDiaSemana(ag.data)}, {formatarData(ag.data)} · {formatarHora(janela.horaInicio)}–{formatarHora(janela.horaFim)}
                <span className="text-slate-400"> · {ag.protocolo}</span>
              </span>
              <span className="mt-1 flex flex-wrap items-center gap-2">
                {(() => {
                  const selo = seloDoCartao(ag);
                  return selo && <span className={`rounded-full px-2 py-0.5 text-[11px] font-semibold ${selo.classe}`}>{selo.texto}</span>;
                })()}
                {ag.status === "SOLICITADO" && (
                  <SeloPrazo situacao={classificarPrazo(ag.data, hoje, regras)} prazo={prazoDecisao(ag.data, regras)} />
                )}
                {ag.calendarSync === "ERRO" && (
                  <span className="text-xs font-semibold text-orange-900">{ag.calendarErro ?? "Falha ao sincronizar com o Google Calendar"}</span>
                )}
              </span>
            </Link>
            {ag.calendarSync === "ERRO" && <BotaoSincronizar id={ag.id} />}
            {p.filtro === "lembretes" && <BotaoLembrete id={ag.id} enviadaEm={enviada ? enviada.toISOString() : null} />}
            {p.filtro === "alinhar" && (
              <Link
                href={hrefPainel(p, { ag: ag.id, avisar: "ALINHAMENTO" })}
                replace
                scroll={false}
                className="rounded-lg border border-orange-300 px-3 py-1.5 text-sm font-semibold text-orange-900"
              >
                Alinhar pelo WhatsApp
              </Link>
            )}
            {p.filtro === "cancelamentos" && (
              <form action={marcarVisto}>
                <input type="hidden" name="id" value={ag.id} />
                <button type="submit" className="rounded-lg border border-slate-300 px-4 py-2 text-sm font-semibold text-slate-700">
                  Visto
                </button>
              </form>
            )}
          </li>
        ))}
      </ul>
    </section>
  );
}
