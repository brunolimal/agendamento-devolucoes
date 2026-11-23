// Google Calendar (RN-14, SPEC §12). Service account + REST (fetch + jose), sem biblioteca do Google.
// Regra de ouro: nada aqui pode quebrar o fluxo principal. Toda chamada tem timeout de 8 s, try/catch e grava calendar_sync.
import { createHash } from "node:crypto";
import { asc, eq, inArray, sql } from "drizzle-orm";
import { importPKCS8, SignJWT } from "jose";
import { getDb } from "@/db";
import { agendamentos, janelas, materiais, portesCaminhao } from "@/db/schema";
import { appUrl } from "@/lib/config";
import { instanteSP } from "@/lib/datas";
import type { Status } from "@/lib/regras";

export const TIMEOUT_CALENDAR_MS = 8_000;
export const LIMITE_RESSINCRONIZAR = 5;

const FUSO = "America/Sao_Paulo";
const ESCOPO = "https://www.googleapis.com/auth/calendar.events";
const URL_TOKEN = "https://oauth2.googleapis.com/token";
const URL_API = "https://www.googleapis.com/calendar/v3/calendars";
const COR_CONFIRMADO = "10"; // verde

export function calendarConfigurado(): boolean {
  const email = process.env.GOOGLE_SERVICE_ACCOUNT_EMAIL ?? "";
  const chave = process.env.GOOGLE_PRIVATE_KEY ?? "";
  const agenda = process.env.GOOGLE_CALENDAR_ID ?? "";
  return email.includes("@") && chave.length > 30 && agenda.length > 3;
}

/** RN-14: DESATIVADO sem variáveis do Google; senão PENDENTE para a sincronização pegar depois. */
export function estadoSyncPendente(): "PENDENTE" | "DESATIVADO" {
  return calendarConfigurado() ? "PENDENTE" : "DESATIVADO";
}

// ---------------------------------------------------------------- partes puras (testáveis)

export type AcaoCalendar = "upsert" | "remover" | "nada";

/** O que fazer com o evento, olhando só o status atual (idempotente: não depende do que mudou). */
export function decidirAcao(status: Status, eventId: string | null): AcaoCalendar {
  if (status === "CONFIRMADO") return "upsert";
  if (status === "RECUSADO" || status === "CANCELADO_CLIENTE" || status === "CANCELADO_EMPRESA" || status === "NAO_COMPARECEU") {
    return eventId ? "remover" : "nada";
  }
  return "nada"; // SOLICITADO ainda não tem evento; CONCLUIDO mantém o que existe (RN-14)
}

/**
 * Id do evento derivado do agendamento (hex, válido para o Google). Assim, repetir a criação depois de um
 * timeout não duplica o evento: o Google responde "já existe" e a gente atualiza.
 */
export function idDoEvento(agendamentoId: string): string {
  return `dev${createHash("sha256").update(agendamentoId).digest("hex").slice(0, 40)}`;
}

const VOLUME: Record<string, string> = { PEQUENO: "Pequeno", MEDIO: "Médio", GRANDE: "Grande", NAO_SEI: "Não informado" };

export interface DadosEvento {
  protocolo: string;
  empresa: string;
  nome: string;
  whatsapp: string;
  contrato: string;
  volume: string;
  porteNome: string;
  materiais: string;
  placa: string | null;
  motorista: string | null;
  observacoes: string | null;
  data: string;
  horaInicio: string;
  horaFim: string;
  link: string;
}

export function montarEvento(d: DadosEvento) {
  const linhas = [
    `Contato: ${d.nome} (+${d.whatsapp})`,
    `Empresa: ${d.empresa}`,
    `Contrato / obra: ${d.contrato}`,
    `Materiais: ${d.materiais || "—"}`,
    `Volume: ${VOLUME[d.volume] ?? d.volume}`,
    `Porte: ${d.porteNome}`,
    `Placa: ${d.placa ?? "—"}`,
    `Motorista: ${d.motorista ?? "—"}`,
    `Observações: ${d.observacoes ?? "—"}`,
    `Painel: ${d.link}`,
  ];
  return {
    summary: `✅ ${d.empresa} · ${d.porteNome} · ${d.protocolo}`,
    description: linhas.join("\n"),
    colorId: COR_CONFIRMADO,
    status: "confirmed",
    start: { dateTime: instanteSP(d.data, d.horaInicio.slice(0, 5)).toISOString(), timeZone: FUSO },
    end: { dateTime: instanteSP(d.data, d.horaFim.slice(0, 5)).toISOString(), timeZone: FUSO },
  };
}

export class ErroGoogle extends Error {
  constructor(
    readonly tipo: "http" | "timeout" | "rede" | "chave" | "autenticacao",
    readonly status?: number,
  ) {
    super(`${tipo}${status ? ` ${status}` : ""}`);
  }
}

/** Mensagem curta em pt-BR para o painel. Nunca inclui chave, token ou corpo da resposta. */
export function mensagemDeErro(e: unknown): string {
  if (e instanceof ErroGoogle) {
    if (e.tipo === "timeout") return "O Google não respondeu em 8 segundos. Tente sincronizar de novo.";
    if (e.tipo === "rede") return "Não foi possível falar com o Google (sem conexão). Tente sincronizar de novo.";
    if (e.tipo === "chave") return "A chave da conta de serviço (GOOGLE_PRIVATE_KEY) é inválida.";
    if (e.tipo === "autenticacao") return "O Google recusou a conta de serviço. Confira o e-mail e a chave.";
    if (e.status === 401 || e.status === 403) return "Sem permissão na agenda. Compartilhe a agenda com a conta de serviço (fazer alterações em eventos) e ative a Google Calendar API.";
    if (e.status === 404) return "Agenda não encontrada. Confira o GOOGLE_CALENDAR_ID.";
    if (e.status === 429 || (e.status && e.status >= 500)) return `O Google está indisponível no momento (erro ${e.status}). Tente de novo.`;
    return `O Google recusou a operação (erro ${e.status}).`;
  }
  return "Erro inesperado ao sincronizar com o Google Calendar.";
}

// ---------------------------------------------------------------- Google

let tokenEmCache: { valor: string; expira: number } | null = null;

/** Esquece o token guardado (usado nos testes, que trocam de credenciais). */
export function limparTokenEmCache(): void {
  tokenEmCache = null;
}

function chavePrivada(): string {
  return (process.env.GOOGLE_PRIVATE_KEY ?? "").trim().replace(/^"|"$/g, "").replace(/\\n/g, "\n");
}

async function obterToken(signal: AbortSignal): Promise<string> {
  if (tokenEmCache && tokenEmCache.expira > Date.now() + 60_000) return tokenEmCache.valor;
  const email = process.env.GOOGLE_SERVICE_ACCOUNT_EMAIL ?? "";
  let assertion: string;
  try {
    const chave = await importPKCS8(chavePrivada(), "RS256");
    assertion = await new SignJWT({ scope: ESCOPO })
      .setProtectedHeader({ alg: "RS256", typ: "JWT" })
      .setIssuer(email)
      .setAudience(URL_TOKEN)
      .setIssuedAt()
      .setExpirationTime("1h")
      .sign(chave);
  } catch {
    throw new ErroGoogle("chave");
  }
  const res = await fetchGoogle(URL_TOKEN, {
    method: "POST",
    headers: { "Content-Type": "application/x-www-form-urlencoded" },
    body: new URLSearchParams({ grant_type: "urn:ietf:params:oauth:grant-type:jwt-bearer", assertion }),
    signal,
  });
  if (!res.ok) throw new ErroGoogle("autenticacao", res.status);
  const corpo = (await res.json()) as { access_token?: string; expires_in?: number };
  if (!corpo.access_token) throw new ErroGoogle("autenticacao");
  tokenEmCache = { valor: corpo.access_token, expira: Date.now() + (corpo.expires_in ?? 3600) * 1000 };
  return corpo.access_token;
}

async function fetchGoogle(url: string, init: RequestInit & { signal: AbortSignal }): Promise<Response> {
  try {
    return await fetch(url, init);
  } catch (e) {
    const nome = e instanceof Error ? e.name : "";
    throw new ErroGoogle(nome === "TimeoutError" || nome === "AbortError" ? "timeout" : "rede");
  }
}

async function chamar(metodo: string, caminho: string, corpo: unknown, signal: AbortSignal): Promise<number> {
  const token = await obterToken(signal);
  const agenda = encodeURIComponent(process.env.GOOGLE_CALENDAR_ID ?? "");
  const res = await fetchGoogle(`${URL_API}/${agenda}/events${caminho}`, {
    method: metodo,
    headers: { Authorization: `Bearer ${token}`, ...(corpo ? { "Content-Type": "application/json" } : {}) },
    body: corpo ? JSON.stringify(corpo) : undefined,
    signal,
  });
  if (res.status === 401) tokenEmCache = null;
  return res.status;
}

const deu = (status: number) => status >= 200 && status < 300;
function exigir(status: number) {
  if (!deu(status)) throw new ErroGoogle("http", status);
}

/** Cria ou atualiza (e "ressuscita" um evento apagado antes, que o Google ainda guarda como cancelado). */
export async function upsertEvento(agendamentoId: string, existente: string | null, evento: ReturnType<typeof montarEvento>, signal: AbortSignal): Promise<string> {
  const eid = existente ?? idDoEvento(agendamentoId);
  if (existente) {
    const s = await chamar("PATCH", `/${eid}`, evento, signal);
    if (s !== 404 && s !== 410) {
      exigir(s);
      return eid;
    }
  }
  let s = await chamar("POST", "", { ...evento, id: eid }, signal);
  if (s === 409) s = await chamar("PATCH", `/${eid}`, evento, signal);
  exigir(s);
  return eid;
}

export async function removerEvento(eventId: string, signal: AbortSignal): Promise<void> {
  const s = await chamar("DELETE", `/${eventId}`, undefined, signal);
  if (s !== 404 && s !== 410) exigir(s); // já não existe = objetivo cumprido
}

// ---------------------------------------------------------------- sincronização

export type ResultadoSync = { estado: "OK" | "ERRO" | "DESATIVADO" | "NAO_APLICA"; erro?: string };

/**
 * Sincroniza um agendamento com o Google Calendar, pelo status atual: cria, atualiza ou remove o evento.
 * Idempotente e nunca lança: o resultado vai para calendar_sync / calendar_erro.
 */
export async function syncAgendamento(id: string): Promise<ResultadoSync> {
  if (!calendarConfigurado()) return { estado: "DESATIVADO" };
  try {
    const db = getDb();
    const [linha] = await db
      .select({ ag: agendamentos, janela: janelas, porte: portesCaminhao })
      .from(agendamentos)
      .innerJoin(janelas, eq(janelas.id, agendamentos.janelaId))
      .innerJoin(portesCaminhao, eq(portesCaminhao.codigo, agendamentos.porteCodigo))
      .where(eq(agendamentos.id, id));
    if (!linha) return { estado: "ERRO", erro: "Agendamento não encontrado." };
    const { ag, janela, porte } = linha;

    const acao = decidirAcao(ag.status, ag.calendarEventId);
    let eventId = ag.calendarEventId;
    let estado: "OK" | "ERRO" | "NAO_APLICA" = acao === "nada" && !eventId ? "NAO_APLICA" : "OK";
    let erro: string | null = null;

    if (acao !== "nada") {
      const signal = AbortSignal.timeout(TIMEOUT_CALENDAR_MS);
      try {
        if (acao === "remover" && eventId) {
          await removerEvento(eventId, signal);
          eventId = null;
        } else if (acao === "upsert") {
          const mats = ag.materiais.length ? await db.select().from(materiais).where(inArray(materiais.codigo, ag.materiais)) : [];
          const nomes = [...mats.map((m) => m.nome), ...(ag.materiaisOutros ? [ag.materiaisOutros] : [])].join(", ");
          const base = appUrl() || "http://localhost:3000";
          const evento = montarEvento({
            protocolo: ag.protocolo,
            empresa: ag.empresa,
            nome: ag.nome,
            whatsapp: ag.whatsapp,
            contrato: ag.contrato,
            volume: ag.volume,
            porteNome: porte.nome,
            materiais: nomes,
            placa: ag.placa,
            motorista: ag.motorista,
            observacoes: ag.observacoes,
            data: ag.data,
            horaInicio: janela.horaInicio,
            horaFim: janela.horaFim,
            link: `${base}/painel/agendamentos/${ag.id}`,
          });
          eventId = await upsertEvento(ag.id, eventId, evento, signal);
        }
      } catch (e) {
        estado = "ERRO";
        erro = mensagemDeErro(e);
      }
    }

    // O estado só é gravado se ninguém mexeu no agendamento nesse meio-tempo; se mexeram, essa outra
    // operação já deixou o seu próprio PENDENTE. O id do evento é sempre gravado, para não perder o vínculo.
    await db
      .update(agendamentos)
      .set({
        calendarEventId: eventId,
        calendarErro: erro,
        calendarSync: sql`case when date_trunc('milliseconds', ${agendamentos.atualizadoEm}) = ${ag.atualizadoEm.toISOString()}::timestamptz then ${estado}::calendar_sync else ${agendamentos.calendarSync} end`,
      })
      .where(eq(agendamentos.id, id));

    return estado === "ERRO" ? { estado, erro: erro ?? undefined } : { estado };
  } catch {
    return { estado: "ERRO", erro: "Erro inesperado ao sincronizar com o Google Calendar." };
  }
}

/** RN-14: ao abrir o painel, tenta ressincronizar até 5 pendentes (só PENDENTE; ERRO fica no botão manual). */
export async function ressincronizarPendentes(limite = LIMITE_RESSINCRONIZAR): Promise<number> {
  if (!calendarConfigurado()) return 0;
  try {
    const pendentes = await getDb()
      .select({ id: agendamentos.id })
      .from(agendamentos)
      .where(eq(agendamentos.calendarSync, "PENDENTE"))
      .orderBy(asc(agendamentos.atualizadoEm))
      .limit(limite);
    await Promise.allSettled(pendentes.map((p) => syncAgendamento(p.id)));
    return pendentes.length;
  } catch {
    return 0;
  }
}
