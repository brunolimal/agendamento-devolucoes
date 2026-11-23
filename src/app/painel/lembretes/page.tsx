import { redirect } from "next/navigation";
import { destinoLegado } from "@/lib/painel-url";

// Rota antiga: os lembretes agora são o filtro "Lembretes a enviar" de /painel.
export default async function LembretesLegado({ searchParams }: { searchParams: Promise<Record<string, string | string[] | undefined>> }) {
  redirect(destinoLegado("lembretes", await searchParams));
}
