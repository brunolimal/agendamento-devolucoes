import { z } from "zod";

/** Palavra que o colaborador digita para confirmar o "Resetar demo". */
export const PALAVRA_RESET = "RESETAR";

/** SPEC §13: o modo demo só vale com DEMO_MODE exatamente "true". */
export function demoAtivo(): boolean {
  return process.env.DEMO_MODE === "true";
}

const resetSchema = z.object({ confirmacao: z.literal(PALAVRA_RESET) });

export type ValidacaoReset = { ok: true } | { ok: false; erro: string };

/**
 * Travas do "Resetar demo": só com DEMO_MODE=true e com a palavra de confirmação digitada.
 * (A sessão é exigida pela Server Action; este módulo não importa nada do Google Calendar.)
 */
export function validarReset(entrada: unknown, demoLigado: boolean = demoAtivo()): ValidacaoReset {
  if (!demoLigado) return { ok: false, erro: "O reset só está disponível no ambiente de demonstração." };
  if (!resetSchema.safeParse(entrada).success) return { ok: false, erro: `Digite ${PALAVRA_RESET} para confirmar.` };
  return { ok: true };
}
