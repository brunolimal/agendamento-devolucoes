"use client";

import Link from "next/link";

/** Tela de erro amigável (error.tsx): sem detalhes técnicos, com "Tentar de novo". */
export function TelaDeErro({
  reset,
  voltarPara = "/",
  rotuloVoltar = "Ir para o início",
}: {
  reset: () => void;
  voltarPara?: string;
  rotuloVoltar?: string;
}) {
  return (
    <main className="mx-auto flex min-h-[60vh] max-w-md flex-col items-center justify-center gap-4 px-4 py-10 text-center">
      <h1 className="text-2xl font-bold text-slate-900">Algo deu errado</h1>
      <p role="alert" className="text-slate-700">
        Não foi possível carregar esta página agora. Tente de novo em instantes. Se o problema continuar, fale com a logística.
      </p>
      <div className="flex w-full flex-col gap-2 sm:flex-row">
        <button type="button" onClick={reset} className="flex-1 rounded-xl bg-primaria px-5 py-3 font-semibold text-white">
          Tentar de novo
        </button>
        <Link href={voltarPara} className="flex-1 rounded-xl border border-slate-300 bg-white px-5 py-3 font-semibold text-slate-700">
          {rotuloVoltar}
        </Link>
      </div>
    </main>
  );
}
