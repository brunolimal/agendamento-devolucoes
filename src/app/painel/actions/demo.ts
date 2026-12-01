"use server";

import { revalidatePath } from "next/cache";
import { executarSeed } from "@/db/seed";
import { exigirSessao } from "@/lib/auth";
import { validarReset } from "@/lib/demo";
import type { ResultadoConfig } from "./config";

// Trava contra clique duplo: um reset por vez neste processo.
let emAndamento = false;

/**
 * SPEC §13: apaga as tabelas operacionais e a configuração e recria os dados de exemplo.
 * Só com DEMO_MODE=true, sessão válida e a palavra RESETAR. Não toca no Google Calendar: o seed grava os
 * agendamentos como DESATIVADO e nada aqui importa lib/calendar.
 */
export async function resetarDemo(entrada: unknown): Promise<ResultadoConfig> {
  await exigirSessao();
  const v = validarReset(entrada);
  if (!v.ok) return { ok: false, erro: v.erro };
  if (emAndamento) return { ok: false, erro: "Já existe um reset em andamento. Aguarde alguns segundos." };

  emAndamento = true;
  try {
    const r = await executarSeed();
    revalidatePath("/", "layout");
    return { ok: true, mensagem: `Demonstração reiniciada: ${r.agendamentos} agendamentos de exemplo foram recriados.` };
  } catch {
    return { ok: false, erro: "Não foi possível reiniciar a demonstração agora. Tente de novo em alguns segundos." };
  } finally {
    emAndamento = false;
  }
}
