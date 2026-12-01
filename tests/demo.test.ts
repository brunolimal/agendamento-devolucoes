import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { PALAVRA_RESET, validarReset } from "@/lib/demo";

// Estes testes NUNCA executam o reset no banco: só conferem as travas e que o reset não toca no Google.

describe("validarReset (travas do Resetar demo)", () => {
  it("fora do modo demo recusa, mesmo com a palavra certa", () => {
    const r = validarReset({ confirmacao: PALAVRA_RESET }, false);
    expect(r.ok).toBe(false);
  });

  it("no modo demo exige exatamente RESETAR", () => {
    expect(validarReset({ confirmacao: PALAVRA_RESET }, true)).toEqual({ ok: true });
    for (const errada of ["resetar", "RESETAR ", " RESETAR", "RESET", "", undefined, 1]) {
      expect(validarReset({ confirmacao: errada }, true).ok).toBe(false);
    }
    expect(validarReset(undefined, true).ok).toBe(false);
    expect(validarReset(null, true).ok).toBe(false);
    expect(validarReset("RESETAR", true).ok).toBe(false);
  });

  it("sem argumento explícito lê DEMO_MODE do ambiente (só 'true' vale)", () => {
    const antes = process.env.DEMO_MODE;
    try {
      process.env.DEMO_MODE = "false";
      expect(validarReset({ confirmacao: PALAVRA_RESET }).ok).toBe(false);
      process.env.DEMO_MODE = "TRUE";
      expect(validarReset({ confirmacao: PALAVRA_RESET }).ok).toBe(false);
      process.env.DEMO_MODE = "true";
      expect(validarReset({ confirmacao: PALAVRA_RESET }).ok).toBe(true);
    } finally {
      if (antes === undefined) delete process.env.DEMO_MODE;
      else process.env.DEMO_MODE = antes;
    }
  });
});

describe("o reset não toca no Google Calendar", () => {
  const importaCalendar = /from\s+["'][^"']*calendar[^"']*["']/;

  it.each(["src/lib/demo.ts", "src/app/painel/actions/demo.ts", "src/db/seed.ts", "src/components/painel/config/ResetarDemo.tsx"])(
    "%s não importa nada de calendar",
    (arquivo) => {
      expect(readFileSync(arquivo, "utf8")).not.toMatch(importaCalendar);
    },
  );

  it("o seed grava os agendamentos confirmados como DESATIVADO (a ressincronização só pega PENDENTE)", () => {
    const seed = readFileSync("src/db/seed.ts", "utf8");
    expect(seed).toMatch(/calendarSync:[^\n]*"DESATIVADO"/);
    expect(seed).not.toMatch(/calendarSync:[^\n]*"PENDENTE"/);
  });
});
