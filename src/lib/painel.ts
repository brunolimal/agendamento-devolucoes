import { and, asc, between, desc, eq, gte, ilike, inArray, isNull, lte, or, sql, type SQL } from "drizzle-orm";
import { cache } from "react";
import { getDb } from "@/db";
import { agendamentos, bloqueios, historico, janelas, mensagensEnviadas } from "@/db/schema";
import { buscarDisponibilidade } from "@/lib/disponibilidade";
import { intervaloDaVisao, somarDias } from "@/lib/datas";
import type { ParamsPainel } from "@/lib/painel-url";
import type { Regras } from "@/lib/config";
import { intervaloDoLembrete, type Status } from "@/lib/regras";
import { enviadaEm } from "@/lib/templates";

export const LIMITE_LISTA = 100;

const OCULTOS_POR_PADRAO: Status[] = ["RECUSADO", "CANCELADO_CLIENTE", "CANCELADO_EMPRESA"];
const VISIVEIS: Status[] = ["SOLICITADO", "CONFIRMADO", "CONCLUIDO", "NAO_COMPARECEU"];

export type LinhaAgendamento = {
  ag: typeof agendamentos.$inferSelect;
  janela: typeof janelas.$inferSelect;
};
export type LinhaLembrete = LinhaAgendamento & { enviada: Date | null };

export interface Pendencias {
  aprovar: number;
  vencidos: number;
  alinhar: number;
  lembretes: number;
  cancelamentos: number;
  falhas: number;
  total: number;
}

/** RN-13 (ampliada): confirmados de hoje + dias_lembrete até o primeiro dia com janela ativa, com o estado do lembrete. */
export const lembretesDoPeriodo = cache(async (hoje: string, regras: Regras) => {
  const db = getDb();
  const ativas = await db.selectDistinct({ dia: janelas.diaSemana }).from(janelas).where(eq(janelas.ativo, true));
  const { de, ate } = intervaloDoLembrete(hoje, regras, new Set(ativas.map((a) => a.dia)));

  const confirmados = await db
    .select({ ag: agendamentos, janela: janelas })
    .from(agendamentos)
    .innerJoin(janelas, eq(janelas.id, agendamentos.janelaId))
    .where(and(eq(agendamentos.status, "CONFIRMADO"), gte(agendamentos.data, de), lte(agendamentos.data, ate)))
    .orderBy(asc(agendamentos.data), asc(janelas.horaInicio));

  const ids = confirmados.map((c) => c.ag.id);
  const [mensagens, eventos] =
    ids.length === 0
      ? [[], []]
      : await Promise.all([
          db
            .select({ agendamentoId: mensagensEnviadas.agendamentoId, tipo: mensagensEnviadas.tipo, enviadoEm: mensagensEnviadas.enviadoEm })
            .from(mensagensEnviadas)
            .where(and(inArray(mensagensEnviadas.agendamentoId, ids), eq(mensagensEnviadas.tipo, "LEMBRETE"))),
          db
            .select({ agendamentoId: historico.agendamentoId, acao: historico.acao, criadoEm: historico.criadoEm })
            .from(historico)
            .where(and(inArray(historico.agendamentoId, ids), eq(historico.acao, "REAGENDADO"))),
        ]);

  const linhas: LinhaLembrete[] = confirmados.map(({ ag, janela }) => ({
    ag,
    janela,
    enviada: enviadaEm(
      "LEMBRETE",
      mensagens.filter((m) => m.agendamentoId === ag.id),
      eventos.filter((e) => e.agendamentoId === ag.id),
    ),
  }));
  return { de, ate, linhas };
});

const contar = (where: SQL | undefined) => getDb().select({ n: sql<number>`count(*)::int` }).from(agendamentos).where(where);

/** Contadores da faixa de pendências. */
export async function contarPendencias(hoje: string, regras: Regras): Promise<Pendencias> {
  // RN-06: prazo vencido  =>  data - sla < hoje  =>  data <= hoje + sla - 1
  const limiteVencido = somarDias(hoje, regras.sla_decisao_dias - 1);
  const [[aprovar], [vencidos], [alinhar], [cancelamentos], [falhas]] = await getDb().batch([
    contar(eq(agendamentos.status, "SOLICITADO")),
    contar(and(eq(agendamentos.status, "SOLICITADO"), lte(agendamentos.data, limiteVencido))),
    contar(and(eq(agendamentos.status, "SOLICITADO"), eq(agendamentos.requerAlinhamento, true))),
    contar(and(eq(agendamentos.status, "CANCELADO_CLIENTE"), isNull(agendamentos.vistoEm))),
    contar(eq(agendamentos.calendarSync, "ERRO")),
  ]);
  const { linhas } = await lembretesDoPeriodo(hoje, regras);
  const lembretes = linhas.filter((l) => !l.enviada).length;
  return {
    aprovar: aprovar.n,
    vencidos: vencidos.n,
    alinhar: alinhar.n,
    lembretes,
    cancelamentos: cancelamentos.n,
    falhas: falhas.n,
    total: aprovar.n + lembretes + cancelamentos.n + falhas.n,
  };
}

/** Lista (filtro de pendência, busca ou visão Lista). Busca e status olham todos os status e todas as datas. */
export async function listarAgendamentos(p: ParamsPainel, hoje: string, regras: Regras): Promise<LinhaLembrete[]> {
  if (p.filtro === "lembretes") {
    const { linhas } = await lembretesDoPeriodo(hoje, regras);
    return [...linhas.filter((l) => !l.enviada), ...linhas.filter((l) => l.enviada)];
  }

  const cond: SQL[] = [];
  if (p.filtro === "aprovar") cond.push(eq(agendamentos.status, "SOLICITADO"));
  if (p.filtro === "alinhar") cond.push(eq(agendamentos.status, "SOLICITADO"), eq(agendamentos.requerAlinhamento, true));
  if (p.filtro === "cancelamentos") cond.push(eq(agendamentos.status, "CANCELADO_CLIENTE"), isNull(agendamentos.vistoEm));
  if (p.filtro === "falhas") cond.push(eq(agendamentos.calendarSync, "ERRO"));
  if (p.q) {
    const like = `%${p.q.replace(/[\\%_]/g, "\\$&")}%`;
    const busca = or(
      ilike(agendamentos.protocolo, like),
      ilike(agendamentos.nome, like),
      ilike(agendamentos.empresa, like),
      ilike(agendamentos.contrato, like),
    );
    if (busca) cond.push(busca);
  }
  if (p.status) cond.push(eq(agendamentos.status, p.status));
  if (!p.filtro && !p.q && !p.status) {
    cond.push(gte(agendamentos.data, p.data ?? hoje));
    cond.push(inArray(agendamentos.status, p.cancelados ? [...VISIVEIS, ...OCULTOS_POR_PADRAO] : VISIVEIS));
  }

  const buscando = !p.filtro && (p.q !== undefined || p.status !== undefined);
  const linhas = await getDb()
    .select({ ag: agendamentos, janela: janelas })
    .from(agendamentos)
    .innerJoin(janelas, eq(janelas.id, agendamentos.janelaId))
    .where(cond.length ? and(...cond) : undefined)
    .orderBy(...(buscando ? [desc(agendamentos.data), desc(janelas.horaInicio)] : [asc(agendamentos.data), asc(janelas.horaInicio)]))
    .limit(LIMITE_LISTA);
  return linhas.map((l) => ({ ...l, enviada: null }));
}

/** Dados da grade Dia/Semana: disponibilidade, agendamentos do período e bloqueios. */
export async function carregarCalendario(p: ParamsPainel, hoje: string, regras: Regras) {
  const data = p.data ?? hoje;
  const visao = p.visao === "dia" ? "dia" : "semana";
  const { de, ate } = intervaloDaVisao(data, visao);
  const db = getDb();
  const [dias, linhas, listaBloqueios] = await Promise.all([
    buscarDisponibilidade({ de, ate, hoje, regras, peso: 1, ignorarLimites: true }),
    db
      .select({ ag: agendamentos, janela: janelas })
      .from(agendamentos)
      .innerJoin(janelas, eq(janelas.id, agendamentos.janelaId))
      .where(
        and(
          between(agendamentos.data, de, ate),
          inArray(agendamentos.status, p.cancelados ? [...VISIVEIS, ...OCULTOS_POR_PADRAO] : VISIVEIS),
        ),
      )
      .orderBy(asc(agendamentos.data), asc(janelas.horaInicio), asc(agendamentos.protocolo)),
    db.select().from(bloqueios).where(between(bloqueios.data, de, ate)),
  ]);
  return { data, visao, de, ate, dias, linhas: linhas as LinhaAgendamento[], bloqueios: listaBloqueios };
}
