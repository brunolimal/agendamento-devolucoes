import { describe, expect, it } from "vitest";
import { destinoLegado, emLista, hrefPainel, lerParams } from "@/lib/painel-url";

const ID = "3f2b8c1e-6a4d-4f0b-9c1e-2d7a5b8e9f10";

describe("lerParams", () => {
  it("usa Semana por padrão e ignora lixo", () => {
    const p = lerParams({ visao: "mes", data: "ontem", filtro: "x", ag: "123", avisar: "NADA", status: "FOO" });
    expect(p).toMatchObject({ visao: "semana", cancelados: false });
    expect(p.data).toBeUndefined();
    expect(p.filtro).toBeUndefined();
    expect(p.ag).toBeUndefined();
    expect(p.avisar).toBeUndefined();
    expect(p.status).toBeUndefined();
  });

  it("lê os parâmetros válidos e trata q vazio como ausente", () => {
    const p = lerParams({ visao: "dia", data: "2026-11-02", cancelados: "1", filtro: "aprovar", q: "  acme ", ag: ID, avisar: "CONFIRMACAO" });
    expect(p).toMatchObject({ visao: "dia", data: "2026-11-02", cancelados: true, filtro: "aprovar", q: "acme", ag: ID, avisar: "CONFIRMACAO" });
    expect(lerParams({ q: "   " }).q).toBeUndefined();
  });
});

describe("emLista", () => {
  it("filtro, busca, status ou visão Lista", () => {
    expect(emLista(lerParams({}))).toBe(false);
    expect(emLista(lerParams({ visao: "dia" }))).toBe(false);
    expect(emLista(lerParams({ visao: "lista" }))).toBe(true);
    expect(emLista(lerParams({ filtro: "falhas" }))).toBe(true);
    expect(emLista(lerParams({ q: "x" }))).toBe(true);
    expect(emLista(lerParams({ status: "CONFIRMADO" }))).toBe(true);
  });
});

describe("hrefPainel", () => {
  it("omite os padrões e preserva o resto", () => {
    expect(hrefPainel(lerParams({}))).toBe("/painel");
    const p = lerParams({ visao: "dia", data: "2026-11-02", ag: ID });
    expect(hrefPainel(p, { ag: null })).toBe("/painel?visao=dia&data=2026-11-02");
    expect(hrefPainel(p, { filtro: "lembretes", ag: null })).toBe("/painel?visao=dia&data=2026-11-02&filtro=lembretes");
  });

  it("só leva `avisar` junto com `ag`", () => {
    const p = lerParams({});
    expect(hrefPainel(p, { avisar: "ALINHAMENTO" })).toBe("/painel");
    expect(hrefPainel(p, { ag: ID, avisar: "ALINHAMENTO" })).toBe(`/painel?ag=${ID}&avisar=ALINHAMENTO`);
  });
});

describe("destinoLegado", () => {
  it("agenda: mantém visão, data e cancelados", () => {
    expect(destinoLegado("agenda", { visao: "dia", data: "2026-11-02", cancelados: "1" })).toBe("/painel?visao=dia&data=2026-11-02&cancelados=1");
    expect(destinoLegado("agenda", {})).toBe("/painel");
  });

  it("lembretes viram o filtro", () => {
    expect(destinoLegado("lembretes", {})).toBe("/painel?filtro=lembretes");
  });

  it("agendamentos: prazo vencido, busca e lista", () => {
    expect(destinoLegado("agendamentos", { status: "SOLICITADO", ate: "2026-11-05" })).toBe("/painel?filtro=aprovar");
    expect(destinoLegado("agendamentos", { q: "acme", status: "CONFIRMADO" })).toBe("/painel?q=acme&status=CONFIRMADO");
    expect(destinoLegado("agendamentos", {})).toBe("/painel?visao=lista");
  });
});
