import { revalidatePath } from "next/cache";
import { after } from "next/server";
import { calendarConfigurado, ressincronizarPendentes, syncAgendamento } from "@/lib/calendar";

/**
 * Sincroniza com o Google DEPOIS de responder ao usuário (RN-14): a operação já foi gravada e a tela volta na hora.
 * Sem as variáveis do Google, não faz nada.
 */
export function sincronizarDepois(id: string): void {
  if (!calendarConfigurado()) return;
  try {
    after(async () => {
      await syncAgendamento(id);
      try {
        revalidatePath("/painel", "layout");
      } catch {
        // fora de um contexto que aceite revalidar: o auto-refresh do painel mostra o resultado
      }
    });
  } catch {
    // sem contexto de requisição: a ressincronização de pendentes pega depois
  }
}

/** Ao abrir o painel: tenta ressincronizar até 5 pendentes, sem atrasar a tela. */
export function ressincronizarDepois(): void {
  if (!calendarConfigurado()) return;
  try {
    after(() => ressincronizarPendentes());
  } catch {
    // idem
  }
}
