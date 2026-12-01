export type NivelOcupacao = "livre" | "quase" | "cheia";

/** Preenchimento da barra de vagas, de 0 a 100 (acima da capacidade, por vaga forçada, trava em 100). */
export function percentualOcupacao(ocupado: number, capacidade: number): number {
  if (capacidade <= 0) return 100;
  return Math.min(100, Math.max(0, Math.round((ocupado / capacidade) * 100)));
}

/** Verde até 74%, âmbar de 75% a 99%, vermelho quando cheia (ou sem capacidade). */
export function nivelOcupacao(ocupado: number, capacidade: number): NivelOcupacao {
  if (capacidade <= 0 || ocupado >= capacidade) return "cheia";
  return ocupado * 100 >= capacidade * 75 ? "quase" : "livre";
}
