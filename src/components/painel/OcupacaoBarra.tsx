import { nivelOcupacao, percentualOcupacao } from "@/lib/ocupacao";

const COR = { livre: "bg-green-600", quase: "bg-amber-500", cheia: "bg-red-600" } as const;
const TEXTO = { livre: "text-slate-600", quase: "text-amber-800", cheia: "text-red-800" } as const;

/** Barra de vagas da janela (RN-02: a contagem nunca inclui cancelados/recusados). O número fica sempre ao lado. */
export function OcupacaoBarra({ ocupado, capacidade }: { ocupado: number; capacidade: number }) {
  const nivel = nivelOcupacao(ocupado, capacidade);
  return (
    <div className="flex items-center gap-2" title="Vagas usadas / capacidade da janela">
      <div
        role="meter"
        aria-label="Vagas ocupadas"
        aria-valuemin={0}
        aria-valuemax={capacidade}
        aria-valuenow={Math.min(ocupado, capacidade)}
        aria-valuetext={`${ocupado} de ${capacidade} vagas`}
        className="h-1.5 min-w-8 flex-1 overflow-hidden rounded-full bg-slate-200"
      >
        <div className={`h-full rounded-full ${COR[nivel]}`} style={{ width: `${percentualOcupacao(ocupado, capacidade)}%` }} />
      </div>
      <span className={`whitespace-nowrap text-xs font-semibold tabular-nums ${TEXTO[nivel]}`}>
        {ocupado}/{capacidade} vagas
      </span>
    </div>
  );
}
