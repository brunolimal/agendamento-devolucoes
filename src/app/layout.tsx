import type { Metadata } from "next";
import type { CSSProperties } from "react";
import { FaixaDemo } from "@/components/painel/FaixaDemo";
import { getConfig } from "@/lib/config";
import "./globals.css";

// A marca vem do banco: nenhuma página é gerada estaticamente.
export const dynamic = "force-dynamic";

export async function generateMetadata(): Promise<Metadata> {
  const { marca } = await getConfig();
  return { title: marca.nome, description: marca.texto_boas_vindas };
}

export default async function RootLayout({ children }: { children: React.ReactNode }) {
  const { marca } = await getConfig();
  return (
    <html lang="pt-BR">
      <body style={{ "--cor-primaria": marca.cor_primaria } as CSSProperties}>
        <a
          href="#conteudo"
          className="sr-only focus:not-sr-only focus:fixed focus:left-2 focus:top-2 focus:z-50 focus:rounded-lg focus:bg-white focus:px-4 focus:py-2 focus:font-semibold focus:text-slate-900 focus:shadow-lg"
        >
          Ir para o conteúdo
        </a>
        <FaixaDemo />
        <div id="conteudo" tabIndex={-1} className="outline-none">
          {children}
        </div>
      </body>
    </html>
  );
}
