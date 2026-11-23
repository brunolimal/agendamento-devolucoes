import Link from "next/link";
import { COR_STATUS, ROTULO_STATUS } from "@/components/ui/StatusBadge";
import type { JanelaDisponivel } from "@/lib/disponibilidade";
import { formatarDiaSemana, formatarHora, somarDias } from "@/lib/datas";
import type { carregarCalendario, LinhaAgendamento } from "@/lib/painel";
import { hrefPainel, type ParamsPainel, type Visao } from "@/lib/painel-url";

const diaMes = (data: string) => `${data.slice(8)}/${data.slice(5, 7)}`;
const botao = "rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm font-semibold text-slate-700 hover:bg-slate-100";
const botaoAtivo = "rounded-lg bg-primaria px-3 py-2 text-sm font-semibold text-white";

/** Ocupação X/Y: a contagem nunca inclui cancelados/recusados (RN-02). */
function Ocupacao({ ocupado, capacidade }: { ocupado: number; capacidade: number }) {
  const cheia = capacidade > 0 && ocupado >= capacidade;
  const classe = cheia
    ? "bg-red-100 text-red-900 ring-red-300"
    : ocupado > 0
      ? "bg-amber-100 text-amber-900 ring-amber-300"
      : "bg-slate-100 text-slate-700 ring-slate-300";
  return (
    <span className={`rounded-full px-2.5 py-0.5 text-xs font-bold ring-1 ring-inset ${classe}`} title="Ocupação (vagas usadas / capacidade)">
      {ocupado}/{capacidade}
    </span>
  );
}

/** Barra de ferramentas: navegação de período, visões Semana/Dia/Lista e "mostrar cancelados". */
export function BarraCalendario({ p, hoje, data, visao }: { p: ParamsPainel; hoje: string; data: string; visao: Visao }) {
  const grade = visao !== "lista";
  const passo = visao === "dia" ? 1 : 7;
  const limpar = { filtro: null, q: null, status: null, ag: null } as const;
  const hrefVisao = (v: Visao) => hrefPainel(p, { ...limpar, visao: v, data });
  const hrefData = (d: string) => hrefPainel(p, { ...limpar, data: d });

  return (
    <div className="flex flex-wrap items-center gap-2">
      {grade && (
        <>
          <Link href={hrefData(somarDias(data, -passo))} replace scroll={false} className={botao} aria-label="Anterior">
            ‹
          </Link>
          <Link href={hrefData(hoje)} replace scroll={false} className={botao}>
            Hoje
          </Link>
          <Link href={hrefData(somarDias(data, passo))} replace scroll={false} className={botao} aria-label="Próximo">
            ›
          </Link>
        </>
      )}
      <span className="ml-auto flex flex-wrap gap-2">
        {(["semana", "dia", "lista"] as const).map((v) => (
          <Link
            key={v}
            href={hrefVisao(v)}
            replace
            scroll={false}
            aria-current={visao === v ? "true" : undefined}
            className={visao === v ? botaoAtivo : botao}
          >
            {v === "semana" ? "Semana" : v === "dia" ? "Dia" : "Lista"}
          </Link>
        ))}
        {!p.filtro && !p.q && !p.status && (
          <Link href={hrefPainel(p, { cancelados: !p.cancelados, ag: null })} replace scroll={false} className={p.cancelados ? botaoAtivo : botao}>
            {p.cancelados ? "Ocultar cancelados" : "Mostrar cancelados"}
          </Link>
        )}
      </span>
    </div>
  );
}

/** Cartão de agendamento: cor do status; abre a gaveta (`replace`, para o Voltar não acumular aberturas). */
export function CartaoAgendamento({ ag, p, detalhado = false }: { ag: LinhaAgendamento["ag"]; p: ParamsPainel; detalhado?: boolean }) {
  return (
    <Link
      href={hrefPainel(p, { ag: ag.id, avisar: null })}
      replace
      scroll={false}
      aria-current={p.ag === ag.id ? "true" : undefined}
      className={`block rounded-lg px-3 py-1.5 text-sm ring-1 ring-inset outline-none focus-visible:ring-2 focus-visible:ring-primaria ${COR_STATUS[ag.status]} ${
        p.ag === ag.id ? "ring-2 ring-primaria" : "hover:brightness-95"
      }`}
      title={ROTULO_STATUS[ag.status]}
    >
      <span className="font-semibold">{ag.empresa}</span>
      <span className="opacity-80">
        {" "}
        · {ag.porteCodigo}
        {ag.requerAlinhamento ? " · ⚠️ alinhar" : ""}
      </span>
      {detalhado && (
        <span className="block text-xs opacity-80">
          {ag.nome} · contrato {ag.contrato}
        </span>
      )}
      <span className="block text-xs opacity-80">
        {ROTULO_STATUS[ag.status]} · {ag.protocolo}
      </span>
    </Link>
  );
}

type Dados = Awaited<ReturnType<typeof carregarCalendario>>;

/** Grade Dia/Semana. Em telas pequenas vira uma lista por dia. */
export function GradeCalendario({ p, hoje, dados }: { p: ParamsPainel; hoje: string; dados: Dados }) {
  const { dias, linhas, bloqueios, visao } = dados;
  return (
    <div className={visao === "semana" ? "grid gap-3 lg:grid-cols-7" : "space-y-3"}>
      {dias.map((dia) => {
        const doDia = linhas.filter((l) => l.ag.data === dia.data);
        const bloqueiosDoDia = bloqueios.filter((b) => b.data === dia.data);
        const motivoPorJanela = new Map(bloqueiosDoDia.filter((b) => b.janelaId !== null).map((b) => [b.janelaId, b.motivo]));
        const diaInteiro = bloqueiosDoDia.find((b) => b.janelaId === null);

        // janelas ativas do dia + janelas já inativas que ainda têm agendamentos
        const ativas: JanelaDisponivel[] = dia.janelas;
        const idsAtivas = new Set(ativas.map((j) => j.janelaId));
        const inativas = [...new Map(doDia.filter((l) => !idsAtivas.has(l.janela.id)).map((l) => [l.janela.id, l.janela])).values()];

        return (
          <section
            key={dia.data}
            aria-label={`${formatarDiaSemana(dia.data)} ${diaMes(dia.data)}`}
            className={`min-w-0 space-y-2 rounded-xl bg-white p-3 shadow-sm ring-1 ${dia.data === hoje ? "ring-primaria" : "ring-slate-200"}`}
          >
            <h2 className="flex flex-wrap items-center gap-2 text-sm font-semibold capitalize">
              {formatarDiaSemana(dia.data)} {diaMes(dia.data)}
              {dia.data === hoje && <span className="rounded-full bg-primaria px-2 py-0.5 text-xs text-white">hoje</span>}
            </h2>
            {diaInteiro && (
              <p className="rounded-lg bg-red-50 px-3 py-2 text-xs text-red-900 ring-1 ring-red-200">Dia bloqueado: {diaInteiro.motivo}</p>
            )}
            {ativas.length === 0 && inativas.length === 0 && <p className="text-sm text-slate-500">Sem janelas.</p>}

            {ativas.map((j) => (
              <div key={j.janelaId} className="space-y-1.5 border-t border-slate-100 pt-2">
                <div className="flex flex-wrap items-center gap-2 text-sm">
                  <span className="font-semibold">
                    {formatarHora(j.horaInicio)} às {formatarHora(j.horaFim)}
                  </span>
                  <Ocupacao ocupado={j.ocupado} capacidade={j.capacidade} />
                  {motivoPorJanela.has(j.janelaId) && <span className="text-xs text-red-800">bloqueada: {motivoPorJanela.get(j.janelaId)}</span>}
                </div>
                {doDia
                  .filter((l) => l.ag.janelaId === j.janelaId)
                  .map(({ ag }) => (
                    <CartaoAgendamento key={ag.id} ag={ag} p={p} detalhado={visao === "dia"} />
                  ))}
              </div>
            ))}

            {inativas.map((janela) => (
              <div key={janela.id} className="space-y-1.5 border-t border-slate-100 pt-2">
                <div className="flex items-center gap-2 text-sm">
                  <span className="font-semibold">
                    {formatarHora(janela.horaInicio)} às {formatarHora(janela.horaFim)}
                  </span>
                  <span className="text-xs text-slate-500">janela desativada</span>
                </div>
                {doDia
                  .filter((l) => l.janela.id === janela.id)
                  .map(({ ag }) => (
                    <CartaoAgendamento key={ag.id} ag={ag} p={p} detalhado={visao === "dia"} />
                  ))}
              </div>
            ))}
          </section>
        );
      })}
    </div>
  );
}
