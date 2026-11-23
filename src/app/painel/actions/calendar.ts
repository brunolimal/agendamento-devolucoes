"use server";

import { revalidatePath } from "next/cache";
import { exigirSessao } from "@/lib/auth";
import { calendarConfigurado, syncAgendamento } from "@/lib/calendar";
import { idSchema } from "@/lib/validacao";

export type ResultadoSincronizar = { ok: true } | { ok: false; erro: string };

/** Botão "Sincronizar" (RN-14): tenta de novo agora e espera o resultado (até 8 s). */
export async function sincronizarAgendamento(entrada: unknown): Promise<ResultadoSincronizar> {
  await exigirSessao();
  const id = idSchema.safeParse(entrada);
  if (!id.success) return { ok: false, erro: "Dados inválidos. Atualize a página e tente de novo." };
  if (!calendarConfigurado()) return { ok: false, erro: "O Google Calendar não está configurado neste ambiente." };

  const r = await syncAgendamento(id.data);
  revalidatePath("/painel", "layout");
  return r.estado === "ERRO" ? { ok: false, erro: r.erro ?? "Não foi possível sincronizar." } : { ok: true };
}
