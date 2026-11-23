import { notFound } from "next/navigation";
import { DetalheAgendamento } from "@/components/painel/DetalheAgendamento";
import { exigirSessao } from "@/lib/auth";
import { idSchema } from "@/lib/validacao";

// Link direto para um agendamento (os links ?avisar=TIPO dependem desta página).
export default async function PaginaAgendamento({
  params,
  searchParams,
}: {
  params: Promise<{ id: string }>;
  searchParams: Promise<{ avisar?: string | string[] }>;
}) {
  await exigirSessao();
  const { id } = await params;
  if (!idSchema.safeParse(id).success) notFound();
  const avisar = (await searchParams).avisar;

  return (
    <main className="mx-auto max-w-3xl space-y-6 px-4 py-6">
      <DetalheAgendamento id={id} avisar={typeof avisar === "string" ? avisar : undefined} modo="pagina" />
    </main>
  );
}
