import { redirect } from "next/navigation";
import { destinoLegado } from "@/lib/painel-url";

// Rota antiga: a lista virou a busca e a visão Lista de /painel.
export default async function AgendamentosLegado({ searchParams }: { searchParams: Promise<Record<string, string | string[] | undefined>> }) {
  redirect(destinoLegado("agendamentos", await searchParams));
}
