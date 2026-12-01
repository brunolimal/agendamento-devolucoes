import { ROTULO_STATUS } from "@/components/ui/StatusBadge";
import type { Status } from "@/lib/regras";

/** Faixa colorida da lateral do cartão, por status (o "alinhar" tem cor própria). */
const BARRA: Record<Status, string> = {
  SOLICITADO: "bg-yellow-500",
  CONFIRMADO: "bg-green-600",
  CONCLUIDO: "bg-blue-600",
  NAO_COMPARECEU: "bg-orange-500",
  CANCELADO_CLIENTE: "bg-red-600",
  CANCELADO_EMPRESA: "bg-red-600",
  RECUSADO: "bg-slate-400",
};

const SELO: Record<Status, string> = {
  SOLICITADO: "bg-yellow-100 text-yellow-900",
  CONFIRMADO: "bg-green-100 text-green-900",
  CONCLUIDO: "bg-blue-100 text-blue-900",
  NAO_COMPARECEU: "bg-orange-100 text-orange-900",
  CANCELADO_CLIENTE: "bg-red-100 text-red-900",
  CANCELADO_EMPRESA: "bg-red-100 text-red-900",
  RECUSADO: "bg-slate-200 text-slate-800",
};

const SELO_ALINHAR = "bg-orange-100 text-orange-900";

interface Visual {
  status: Status;
  requerAlinhamento: boolean;
}

/** Cor da faixa lateral. */
export function corDaBarra(ag: Visual): string {
  return ag.requerAlinhamento && ag.status === "SOLICITADO" ? "bg-orange-500" : BARRA[ag.status];
}

/**
 * Texto pequeno do cartão: só para o que pede ação ("A confirmar", "Alinhar") ou não está confirmado.
 * "Confirmado" não leva texto (a faixa verde basta), para o calendário ficar limpo.
 */
export function seloDoCartao(ag: Visual): { texto: string; classe: string } | null {
  if (ag.requerAlinhamento && (ag.status === "SOLICITADO" || ag.status === "CONFIRMADO")) {
    return { texto: "Alinhar", classe: SELO_ALINHAR };
  }
  if (ag.status === "CONFIRMADO") return null;
  return { texto: ag.status === "SOLICITADO" ? "A confirmar" : ROTULO_STATUS[ag.status], classe: SELO[ag.status] };
}
