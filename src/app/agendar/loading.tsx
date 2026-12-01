import { Carregando } from "@/components/ui/Carregando";

export default function CarregandoAgendar() {
  return (
    <main className="mx-auto max-w-xl px-4 py-6">
      <Carregando rotulo="Carregando o agendamento..." />
    </main>
  );
}
