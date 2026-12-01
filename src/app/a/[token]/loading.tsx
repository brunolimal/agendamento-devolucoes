import { Carregando } from "@/components/ui/Carregando";

export default function CarregandoAgendamento() {
  return (
    <main className="mx-auto max-w-xl px-4 py-6">
      <Carregando rotulo="Carregando seu agendamento..." />
    </main>
  );
}
