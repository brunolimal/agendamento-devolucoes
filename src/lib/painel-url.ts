import { z } from "zod";
import { statusAgendamento } from "@/db/schema";
import { TIPOS_MENSAGEM, type TipoMensagem } from "@/lib/templates";
import { idSchema } from "@/lib/validacao";

/** Pendências clicáveis da tela única (/painel). */
export const FILTROS = ["aprovar", "alinhar", "lembretes", "cancelamentos", "falhas"] as const;
export type Filtro = (typeof FILTROS)[number];

export type Visao = "dia" | "semana" | "lista";
type StatusFiltro = (typeof statusAgendamento.enumValues)[number];

export interface ParamsPainel {
  visao: Visao;
  data?: string;
  cancelados: boolean;
  filtro?: Filtro;
  q?: string;
  status?: StatusFiltro;
  /** Agendamento aberto na gaveta. */
  ag?: string;
  /** Abre o painel "Avisar o cliente" na gaveta. */
  avisar?: TipoMensagem;
}

const vazioParaUndefined = (v: unknown) => (typeof v === "string" && v.trim() !== "" ? v : undefined);

const paramsSchema = z.object({
  visao: z.enum(["dia", "semana", "lista"]).catch("semana"),
  data: z.iso.date().optional().catch(undefined),
  cancelados: z.literal("1").optional().catch(undefined),
  filtro: z.enum(FILTROS).optional().catch(undefined),
  q: z.string().trim().max(100).optional().catch(undefined),
  status: z.enum(statusAgendamento.enumValues).optional().catch(undefined),
  ag: idSchema.optional().catch(undefined),
  avisar: z.enum(TIPOS_MENSAGEM).optional().catch(undefined),
});

const primeiro = (v: string | string[] | undefined) => (Array.isArray(v) ? v[0] : v);

export function lerParams(bruto: Record<string, string | string[] | undefined>): ParamsPainel {
  const r = paramsSchema.parse({
    visao: primeiro(bruto.visao),
    data: vazioParaUndefined(primeiro(bruto.data)),
    cancelados: primeiro(bruto.cancelados),
    filtro: primeiro(bruto.filtro),
    q: vazioParaUndefined(primeiro(bruto.q)),
    status: vazioParaUndefined(primeiro(bruto.status)),
    ag: primeiro(bruto.ag),
    avisar: primeiro(bruto.avisar),
  });
  return { ...r, cancelados: r.cancelados === "1" };
}

/** Filtro, busca ou visão Lista: tudo que não é a grade de um período. */
export function emLista(p: ParamsPainel): boolean {
  return p.visao === "lista" || p.filtro !== undefined || p.q !== undefined || p.status !== undefined;
}

type Mudancas = { [K in keyof ParamsPainel]?: ParamsPainel[K] | null };

/** Monta o link do painel a partir dos parâmetros atuais; `null` remove o parâmetro. */
export function hrefPainel(atual: ParamsPainel, mudancas: Mudancas = {}): string {
  const v = { ...atual, ...mudancas };
  const q = new URLSearchParams();
  if (v.visao && v.visao !== "semana") q.set("visao", v.visao);
  if (v.data) q.set("data", v.data);
  if (v.cancelados) q.set("cancelados", "1");
  if (v.filtro) q.set("filtro", v.filtro);
  if (v.q) q.set("q", v.q);
  if (v.status) q.set("status", v.status);
  if (v.ag) q.set("ag", v.ag);
  if (v.ag && v.avisar) q.set("avisar", v.avisar);
  const qs = q.toString();
  return qs ? `/painel?${qs}` : "/painel";
}

/** Rotas antigas do painel que agora redirecionam para a tela única. */
export type RotaLegada = "agenda" | "lembretes" | "agendamentos";

export function destinoLegado(rota: RotaLegada, bruto: Record<string, string | string[] | undefined>): string {
  const p = lerParams(bruto);
  const base: ParamsPainel = { visao: "semana", cancelados: false };
  if (rota === "lembretes") return hrefPainel(base, { filtro: "lembretes" });
  if (rota === "agenda") {
    return hrefPainel(base, { visao: p.visao === "lista" ? "semana" : p.visao, data: p.data, cancelados: p.cancelados });
  }
  // lista antiga: "solicitações com prazo vencido" virou o filtro "a aprovar"
  if (p.status === "SOLICITADO" && !p.q && typeof primeiro(bruto.ate) === "string") {
    return hrefPainel(base, { filtro: "aprovar" });
  }
  if (!p.q && !p.status) return hrefPainel(base, { visao: "lista" });
  return hrefPainel(base, { q: p.q, status: p.status });
}
