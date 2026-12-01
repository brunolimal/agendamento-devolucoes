import Link from "next/link";
import { ROTULO_STATUS } from "@/components/ui/StatusBadge";
import type { JanelaDisponivel } from "@/lib/disponibilidade";
import { formatarDiaSemana, formatarHora, somarDias } from "@/lib/datas";
import type { carregarCalendario, LinhaAgendamento } from "@/lib/painel";
import { hrefPainel, type ParamsPainel, type Visao } from "@/lib/painel-url";
import { corDaBarra, seloDoCartao } from "./estilo";
import { OcupacaoBarra } from "./OcupacaoBarra";

const diaMes = (data: string) => `${data.slice(8)}/${data.slice(5, 7)}`;
const foco = "outline-none focus-visible:ring-2 focus-visible:ring-primaria";
const botao = `rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm font-semibold text-slate-700 hover:bg-slate-100 ${foco}`;

/** Barra de ferramentas: navegação de período, visões Semana/Dia/Lista e "mostrar cancelados". */
export function BarraCalendario({ p, hoje, data, visao }: { p: ParamsPainel; hoje: string; data: string; visao: Visao }) {
  const grade = visao !== "lista";
  const passo = visao === "dia" ? 1 : 7;
  const limpar = { filtro: null, q: null, status: null, ag: null } as const;
  const hrefVisao = (v: Visao) => hrefPainel(p, { ...limpar, visao: v, data });
  const hrefData = (d: string) => hrefPainel(p, { ...limpar, data: d });
  const mostraCancelados = !p.filtro && !p.q && !p.status;

  return (
    <div className="flex flex-wrap items-center gap-2">
      {grade && (
        <div className="flex items-center gap-1.5">
          <Link href={hrefData(somarDias(data, -passo))} replace scroll={false} className={botao} aria-label="Anterior">
            ‹
          </Link>
          <Link href={hrefData(hoje)} replace scroll={false} className={botao}>
            Hoje
          </Link>
          <Link href={hrefData(somarDias(data, passo))} replace scroll={false} className={botao} aria-label="Próximo">
            ›
          </Link>
        </div>
      )}
      <div className="ml-auto flex flex-wrap items-center gap-3">
        {mostraCancelados && (
          <Link
            href={hrefPainel(p, { cancelados: !p.cancelados, ag: null })}
            replace
            scroll={false}
            className={`rounded text-sm font-medium text-slate-600 underline-offset-2 hover:underline ${foco}`}
          >
            {p.cancelados ? "Ocultar cancelados" : "Mostrar cancelados"}
          </Link>
        )}
        <div role="group" aria-label="Visão" className="inline-flex overflow-hidden rounded-lg border border-slate-300 bg-white">
          {(["semana", "dia", "lista"] as const).map((v) => (
            <Link
              key={v}
              href={hrefVisao(v)}
              replace
              scroll={false}
              aria-current={visao === v ? "true" : undefined}
              className={`px-3.5 py-2 text-sm font-semibold ${foco} ${
                visao === v ? "bg-primaria text-white" : "text-slate-700 hover:bg-slate-100"
              } ${v !== "semana" ? "border-l border-slate-300" : ""}`}
            >
              {v === "semana" ? "Semana" : v === "dia" ? "Dia" : "Lista"}
            </Link>
          ))}
        </div>
      </div>
    </div>
  );
}

/** Cartão de agendamento: faixa colorida do status, empresa e caminhão. Abre a gaveta (`replace`, para o Voltar não acumular). */
export function CartaoAgendamento({ ag, p, detalhado = false }: { ag: LinhaAgendamento["ag"]; p: ParamsPainel; detalhado?: boolean }) {
  const selo = seloDoCartao(ag);
  const aberto = p.ag === ag.id;
  return (
    <Link
      href={hrefPainel(p, { ag: ag.id, avisar: null })}
      replace
      scroll={false}
      aria-current={aberto ? "true" : undefined}
      aria-label={`${ag.empresa}, ${ag.porteCodigo}, ${ROTULO_STATUS[ag.status]}${ag.requerAlinhamento ? ", alinhar" : ""}`}
      className={`relative block overflow-hidden rounded-lg bg-white py-2 pl-4 pr-2.5 shadow-sm ring-1 transition hover:shadow ${foco} ${
        aberto ? "ring-2 ring-primaria" : "ring-slate-200"
      }`}
    >
      <span aria-hidden className={`absolute inset-y-0 left-0 w-1.5 ${corDaBarra(ag)}`} />
      <span className="block text-sm font-semibold leading-tight text-slate-900">{ag.empresa}</span>
      <span className="block text-xs text-slate-500">
        {ag.porteCodigo}
        {detalhado ? ` · ${ag.nome} · contrato ${ag.contrato}` : ""}
      </span>
      {selo && <span className={`mt-1 inline-block rounded-full px-2 py-0.5 text-[11px] font-semibold ${selo.classe}`}>{selo.texto}</span>}
    </Link>
  );
}

type Dados = Awaited<ReturnType<typeof carregarCalendario>>;

/** Grade Dia/Semana. Em telas pequenas vira uma lista por dia; sábado/domingo sem janelas ficam mais estreitos. */
export function GradeCalendario({ p, hoje, dados }: { p: ParamsPainel; hoje: string; dados: Dados }) {
  const { dias, linhas, bloqueios, visao } = dados;
  const dia = visao === "dia";

  const info = dias.map((d) => {
    const doDia = linhas.filter((l) => l.ag.data === d.data);
    const ativas: JanelaDisponivel[] = d.janelas;
    const idsAtivas = new Set(ativas.map((j) => j.janelaId));
    const inativas = [...new Map(doDia.filter((l) => !idsAtivas.has(l.janela.id)).map((l) => [l.janela.id, l.janela])).values()];
    return { d, doDia, ativas, inativas, vazio: ativas.length === 0 && inativas.length === 0 };
  });
  // 7 colunas no computador; dias sem nenhuma janela ocupam bem menos espaço
  const colunas = info.map((i) => (i.vazio ? "minmax(0,0.55fr)" : "minmax(0,1fr)")).join(" ");

  return (
    <div
      className={dia ? "space-y-3" : "grid gap-3 lg:[grid-template-columns:var(--colunas)]"}
      style={dia ? undefined : ({ "--colunas": colunas } as React.CSSProperties)}
    >
      {info.map(({ d, doDia, ativas, inativas, vazio }) => {
        const bloqueiosDoDia = bloqueios.filter((b) => b.data === d.data);
        const motivoPorJanela = new Map(bloqueiosDoDia.filter((b) => b.janelaId !== null).map((b) => [b.janelaId, b.motivo]));
        const diaInteiro = bloqueiosDoDia.find((b) => b.janelaId === null);
        const ehHoje = d.data === hoje;

        return (
          <section
            key={d.data}
            aria-label={`${formatarDiaSemana(d.data)} ${diaMes(d.data)}`}
            className={`min-w-0 rounded-xl p-3 ${ehHoje ? "bg-primaria/5 ring-1 ring-primaria/40" : vazio ? "bg-transparent" : "bg-white/60 ring-1 ring-slate-200"}`}
          >
            <h2 className="mb-2 flex flex-wrap items-center gap-2 text-xs font-bold uppercase tracking-wide text-slate-500">
              <span className={ehHoje ? "text-primaria" : ""}>
                {formatarDiaSemana(d.data).slice(0, 3)} {diaMes(d.data)}
              </span>
              {ehHoje && <span className="rounded-full bg-primaria px-2 py-0.5 text-[10px] font-semibold normal-case tracking-normal text-white">hoje</span>}
            </h2>
            {diaInteiro && (
              <p className="mb-2 rounded-lg bg-red-50 px-3 py-2 text-xs font-medium text-red-900 ring-1 ring-red-200">Dia bloqueado: {diaInteiro.motivo}</p>
            )}
            {vazio && <p className="text-xs text-slate-500">Sem janelas</p>}

            <div className="space-y-3">
              {ativas.map((j) => (
                <JanelaBloco
                  key={j.janelaId}
                  titulo={`${formatarHora(j.horaInicio)}–${formatarHora(j.horaFim)}`}
                  barra={<OcupacaoBarra ocupado={j.ocupado} capacidade={j.capacidade} />}
                  aviso={motivoPorJanela.has(j.janelaId) ? `Bloqueada: ${motivoPorJanela.get(j.janelaId)}` : undefined}
                  agendamentos={doDia.filter((l) => l.ag.janelaId === j.janelaId).map((l) => l.ag)}
                  p={p}
                  dia={dia}
                />
              ))}
              {inativas.map((janela) => (
                <JanelaBloco
                  key={janela.id}
                  titulo={`${formatarHora(janela.horaInicio)}–${formatarHora(janela.horaFim)}`}
                  aviso="Janela desativada"
                  agendamentos={doDia.filter((l) => l.janela.id === janela.id).map((l) => l.ag)}
                  p={p}
                  dia={dia}
                />
              ))}
            </div>
          </section>
        );
      })}
    </div>
  );
}

function JanelaBloco({
  titulo,
  barra,
  aviso,
  agendamentos,
  p,
  dia,
}: {
  titulo: string;
  barra?: React.ReactNode;
  aviso?: string;
  agendamentos: LinhaAgendamento["ag"][];
  p: ParamsPainel;
  dia: boolean;
}) {
  return (
    <div className="space-y-1.5">
      <div className="space-y-1">
        <p className="text-sm font-semibold text-slate-800">{titulo}</p>
        {barra}
        {aviso && <p className="text-xs font-medium text-red-800">{aviso}</p>}
      </div>
      <div className={dia ? "grid gap-2 sm:grid-cols-2 lg:grid-cols-3" : "space-y-1.5"}>
        {agendamentos.map((ag) => (
          <CartaoAgendamento key={ag.id} ag={ag} p={p} detalhado={dia} />
        ))}
      </div>
    </div>
  );
}
