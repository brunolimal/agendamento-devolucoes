import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { sair } from "@/app/painel/login/actions";
import { AbreHojeNoCelular } from "@/components/painel/AbreHojeNoCelular";
import { BuscaPainel } from "@/components/painel/BuscaPainel";
import { temSessao } from "@/lib/auth";
import { getConfig } from "@/lib/config";

export const metadata: Metadata = { title: "Painel" };

export default async function LayoutPainel({ children }: { children: React.ReactNode }) {
  const logado = await temSessao();
  const nome = logado ? (await getConfig()).marca.nome : "";
  return (
    <div>
      {logado && (
        <header className="border-b border-slate-200 bg-white">
          <div className="mx-auto flex max-w-7xl flex-wrap items-center gap-x-3 gap-y-2 px-4 py-2.5">
            <Link href="/painel" className="mr-1 rounded text-lg font-bold tracking-tight text-primaria outline-none focus-visible:ring-2 focus-visible:ring-primaria">
              {nome}
            </Link>
            <Suspense fallback={<div className="flex-1" />}>
              <BuscaPainel />
              <AbreHojeNoCelular />
            </Suspense>
            <nav aria-label="Painel" className="ml-auto flex items-center gap-1">
              <Link href="/painel/novo" className="whitespace-nowrap rounded-lg bg-primaria px-3.5 py-2 text-sm font-semibold text-white outline-none hover:brightness-110 focus-visible:ring-2 focus-visible:ring-primaria focus-visible:ring-offset-2">
                + Novo
              </Link>
              <Link
                href="/painel/config"
                aria-label="Configurações"
                title="Configurações"
                className="rounded-lg px-3 py-2 text-lg leading-none text-slate-700 hover:bg-slate-100"
              >
                ⚙
              </Link>
              <form action={sair}>
                <button type="submit" className="whitespace-nowrap rounded-lg px-3 py-2 text-sm font-medium text-slate-500 hover:bg-slate-100">
                  Sair
                </button>
              </form>
            </nav>
          </div>
        </header>
      )}
      {children}
    </div>
  );
}
