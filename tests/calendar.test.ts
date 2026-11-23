import { generateKeyPairSync, randomUUID } from "node:crypto";
import { afterEach, beforeAll, describe, expect, it, vi } from "vitest";
import {
  calendarConfigurado,
  decidirAcao,
  ErroGoogle,
  estadoSyncPendente,
  idDoEvento,
  limparTokenEmCache,
  mensagemDeErro,
  montarEvento,
  removerEvento,
  syncAgendamento,
  upsertEvento,
} from "@/lib/calendar";

const dados = {
  protocolo: "DEV-2611-0001",
  empresa: "Construtora Alfa",
  nome: "João",
  whatsapp: "5511999990000",
  contrato: "OBRA-1",
  volume: "MEDIO",
  porteNome: "Toco",
  materiais: "Escoras, Andaimes",
  placa: null,
  motorista: null,
  observacoes: null,
  data: "2026-11-30",
  horaInicio: "08:00:00",
  horaFim: "10:00:00",
  link: "http://localhost:3000/painel/agendamentos/x",
};

describe("regras puras", () => {
  it("decidirAcao: CONFIRMADO cria/atualiza; fim de vida remove só se há evento", () => {
    expect(decidirAcao("CONFIRMADO", null)).toBe("upsert");
    expect(decidirAcao("CONFIRMADO", "abc")).toBe("upsert");
    for (const s of ["RECUSADO", "CANCELADO_CLIENTE", "CANCELADO_EMPRESA", "NAO_COMPARECEU"] as const) {
      expect(decidirAcao(s, "abc")).toBe("remover");
      expect(decidirAcao(s, null)).toBe("nada");
    }
    expect(decidirAcao("SOLICITADO", null)).toBe("nada");
    expect(decidirAcao("CONCLUIDO", "abc")).toBe("nada"); // concluir mantém o evento (RN-14)
  });

  it("idDoEvento é estável e só usa caracteres válidos do Google", () => {
    const id = randomUUID();
    expect(idDoEvento(id)).toBe(idDoEvento(id));
    expect(idDoEvento(id)).not.toBe(idDoEvento(randomUUID()));
    expect(idDoEvento(id)).toMatch(/^[a-v0-9]{5,1024}$/);
  });

  it("montarEvento: título, cor verde e horário de São Paulo", () => {
    const e = montarEvento(dados);
    expect(e.summary).toBe("✅ Construtora Alfa · Toco · DEV-2611-0001");
    expect(e.colorId).toBe("10");
    expect(e.start).toEqual({ dateTime: "2026-11-30T11:00:00.000Z", timeZone: "America/Sao_Paulo" });
    expect(e.end.dateTime).toBe("2026-11-30T13:00:00.000Z");
    expect(e.description).toContain("Materiais: Escoras, Andaimes");
    expect(e.description).toContain("Painel: http://localhost:3000/painel/agendamentos/x");
  });

  it("mensagemDeErro: texto claro e sem segredo", () => {
    expect(mensagemDeErro(new ErroGoogle("timeout"))).toContain("8 segundos");
    expect(mensagemDeErro(new ErroGoogle("http", 403))).toContain("Compartilhe a agenda");
    expect(mensagemDeErro(new ErroGoogle("http", 404))).toContain("GOOGLE_CALENDAR_ID");
    expect(mensagemDeErro(new ErroGoogle("http", 503))).toContain("503");
    expect(mensagemDeErro(new Error("PRIVATE KEY vazou"))).not.toContain("PRIVATE");
  });
});

describe("modo desativado", () => {
  const guardado = { ...process.env };
  afterEach(() => {
    process.env = { ...guardado };
    vi.unstubAllGlobals();
  });

  it("sem variáveis: DESATIVADO e nenhuma chamada", async () => {
    delete process.env.GOOGLE_SERVICE_ACCOUNT_EMAIL;
    delete process.env.GOOGLE_PRIVATE_KEY;
    delete process.env.GOOGLE_CALENDAR_ID;
    const f = vi.fn();
    vi.stubGlobal("fetch", f);
    expect(calendarConfigurado()).toBe(false);
    expect(estadoSyncPendente()).toBe("DESATIVADO");
    expect(await syncAgendamento(randomUUID())).toEqual({ estado: "DESATIVADO" });
    expect(f).not.toHaveBeenCalled();
  });
});

describe("chamadas ao Google (fetch simulado)", () => {
  const guardado = { ...process.env };
  const chamadas: { metodo: string; url: string; corpo: Record<string, unknown> | null }[] = [];
  let respostas: Array<number | Error> = [];

  beforeAll(() => {
    const { privateKey } = generateKeyPairSync("rsa", {
      modulusLength: 2048,
      privateKeyEncoding: { type: "pkcs8", format: "pem" },
      publicKeyEncoding: { type: "spki", format: "pem" },
    });
    process.env.GOOGLE_SERVICE_ACCOUNT_EMAIL = "robo@projeto.iam.gserviceaccount.com";
    process.env.GOOGLE_PRIVATE_KEY = privateKey.replace(/\n/g, "\\n"); // como vem no .env
    process.env.GOOGLE_CALENDAR_ID = "agenda-teste@group.calendar.google.com";
    return () => {
      process.env = { ...guardado };
    };
  });

  afterEach(() => {
    chamadas.length = 0;
    respostas = [];
    limparTokenEmCache();
    vi.unstubAllGlobals();
  });

  function simular(...status: Array<number | Error>) {
    respostas = status;
    vi.stubGlobal(
      "fetch",
      vi.fn(async (url: string, init?: RequestInit) => {
        if (String(url).includes("oauth2.googleapis.com")) {
          return new Response(JSON.stringify({ access_token: "token-falso", expires_in: 3600 }), { status: 200 });
        }
        chamadas.push({ metodo: init?.method ?? "GET", url: String(url), corpo: init?.body ? JSON.parse(String(init.body)) : null });
        const r = respostas.shift() ?? 200;
        if (r instanceof Error) throw r;
        return new Response([204, 205].includes(r) ? null : "{}", { status: r });
      }),
    );
  }

  const evento = montarEvento(dados);
  const sinal = () => AbortSignal.timeout(8000);

  it("cria com id derivado do agendamento", async () => {
    simular(200);
    const id = randomUUID();
    const eid = await upsertEvento(id, null, evento, sinal());
    expect(eid).toBe(idDoEvento(id));
    expect(chamadas).toHaveLength(1);
    expect(chamadas[0].metodo).toBe("POST");
    expect(chamadas[0].corpo?.id).toBe(eid);
    expect(chamadas[0].url).toContain(encodeURIComponent("agenda-teste@group.calendar.google.com"));
  });

  it("repetir a criação (409 = já existe) atualiza em vez de duplicar", async () => {
    simular(409, 200);
    await upsertEvento(randomUUID(), null, evento, sinal());
    expect(chamadas.map((c) => c.metodo)).toEqual(["POST", "PATCH"]);
    expect(chamadas[1].corpo?.status).toBe("confirmed"); // também ressuscita evento apagado antes
  });

  it("atualiza o evento existente; se ele sumiu no Google (404), recria", async () => {
    simular(200);
    await upsertEvento(randomUUID(), "dev123", evento, sinal());
    expect(chamadas.map((c) => c.metodo)).toEqual(["PATCH"]);
    chamadas.length = 0;
    simular(404, 200);
    await upsertEvento(randomUUID(), "dev123", evento, sinal());
    expect(chamadas.map((c) => c.metodo)).toEqual(["PATCH", "POST"]);
  });

  it("remove; evento que já não existe (404/410) conta como feito", async () => {
    simular(204, 404, 410);
    await removerEvento("dev123", sinal());
    await removerEvento("dev123", sinal());
    await removerEvento("dev123", sinal());
    expect(chamadas.map((c) => c.metodo)).toEqual(["DELETE", "DELETE", "DELETE"]);
  });

  it("erro do Google vira ErroGoogle com o status", async () => {
    simular(403);
    await expect(upsertEvento(randomUUID(), null, evento, sinal())).rejects.toMatchObject({ tipo: "http", status: 403 });
    simular(500);
    await expect(removerEvento("dev123", sinal())).rejects.toMatchObject({ tipo: "http", status: 500 });
  });

  it("timeout e falha de rede viram erros próprios", async () => {
    simular(Object.assign(new Error("t"), { name: "TimeoutError" }));
    await expect(upsertEvento(randomUUID(), null, evento, sinal())).rejects.toMatchObject({ tipo: "timeout" });
    simular(new TypeError("fetch failed"));
    await expect(upsertEvento(randomUUID(), null, evento, sinal())).rejects.toMatchObject({ tipo: "rede" });
  });
});

// Teste real contra o Google: só com CALENDAR_LIVE=1 (cria e apaga um evento na agenda configurada).
describe.skipIf(!process.env.CALENDAR_LIVE)("Google Calendar de verdade", () => {
  it("cria, atualiza, apaga e recria um evento", async () => {
    const id = randomUUID();
    const sinal = () => AbortSignal.timeout(8000);
    const eid = await upsertEvento(id, null, montarEvento({ ...dados, empresa: "TESTE AUTOMATICO" }), sinal());
    try {
      await upsertEvento(id, eid, montarEvento({ ...dados, empresa: "TESTE AUTOMATICO (editado)" }), sinal());
      await removerEvento(eid, sinal());
      await removerEvento(eid, sinal()); // idempotente
      // reconfirmar depois de apagar: mesmo id, volta a existir
      expect(await upsertEvento(id, null, montarEvento({ ...dados, empresa: "TESTE AUTOMATICO (de volta)" }), sinal())).toBe(eid);
    } finally {
      await removerEvento(eid, sinal());
    }
  }, 30_000);
});
