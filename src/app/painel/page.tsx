import { Suspense } from "react";
import { AtualizaAuto } from "@/components/painel/AtualizaAuto";
import { BarraCalendario, GradeCalendario } from "@/components/painel/Calendario";
import { DetalheAgendamento } from "@/components/painel/DetalheAgendamento";
import { FaixaPendencias } from "@/components/painel/FaixaPendencias";
import { GavetaAgendamento } from "@/components/painel/GavetaAgendamento";
import { ListaAgendamentos } from "@/components/painel/ListaAgendamentos";
import { exigirSessao } from "@/lib/auth";
import { ressincronizarDepois } from "@/lib/calendar-acao";
import { getConfig } from "@/lib/config";
import { hojeSP } from "@/lib/datas";
import { carregarCalendario, contarPendencias, listarAgendamentos } from "@/lib/painel";
import { emLista, hrefPainel, lerParams } from "@/lib/painel-url";

// Tela única do painel: pendências no topo, calendário (ou lista) e gaveta do agendamento. O estado vive na URL.
export default async function Painel({ searchParams }: { searchParams: Promise<Record<string, string | string[] | undefined>> }) {
  await exigirSessao();
  const p = lerParams(await searchParams);
  const { regras } = await getConfig();
  const hoje = hojeSP();
  ressincronizarDepois(); // RN-14: até 5 pendentes, em segundo plano
  const lista = emLista(p);
  const data = p.data ?? hoje;
  const visao = lista ? "lista" : p.visao;

  const [pendencias, linhas, calendario] = await Promise.all([
    contarPendencias(hoje, regras),
    lista ? listarAgendamentos(p, hoje, regras) : Promise.resolve([]),
    lista ? Promise.resolve(null) : carregarCalendario(p, hoje, regras),
  ]);

  const diaMes = (d: string) => `${d.slice(8)}/${d.slice(5, 7)}`;
  const titulo = calendario
    ? calendario.visao === "dia"
      ? diaMes(calendario.de)
      : `Semana de ${diaMes(calendario.de)} a ${diaMes(calendario.ate)}`
    : null;

  return (
    <main className="mx-auto max-w-7xl space-y-4 px-4 py-4">
      <AtualizaAuto pendentes={pendencias.total} pausado={Boolean(p.ag)} />
      <h1 className="sr-only">Painel de agendamentos</h1>
      <FaixaPendencias p={p} pendencias={pendencias} />
      <BarraCalendario p={p} hoje={hoje} data={data} visao={visao} />
      {titulo && <p className="font-semibold">{titulo}</p>}

      {calendario ? <GradeCalendario p={p} hoje={hoje} dados={calendario} /> : <ListaAgendamentos p={p} linhas={linhas} hoje={hoje} regras={regras} />}

      {p.ag && (
        <GavetaAgendamento
          key={`${p.ag}:${p.avisar ?? ""}`}
          fecharHref={hrefPainel(p, { ag: null, avisar: null })}
          paginaHref={`/painel/agendamentos/${p.ag}${p.avisar ? `?avisar=${p.avisar}` : ""}`}
        >
          <Suspense fallback={<p className="text-slate-500">Carregando...</p>}>
            <DetalheAgendamento id={p.ag} avisar={p.avisar} modo="gaveta" />
          </Suspense>
        </GavetaAgendamento>
      )}
    </main>
  );
}
