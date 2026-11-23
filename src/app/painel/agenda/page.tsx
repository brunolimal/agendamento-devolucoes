import { redirect } from "next/navigation";
import { destinoLegado } from "@/lib/painel-url";

// Rota antiga: a agenda agora é a tela única /painel.
export default async function AgendaLegada({ searchParams }: { searchParams: Promise<Record<string, string | string[] | undefined>> }) {
  redirect(destinoLegado("agenda", await searchParams));
}
