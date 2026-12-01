"use client";

import { useRouter } from "next/navigation";
import { useEffect, useRef } from "react";

interface Props {
  /** Link do painel sem `ag`/`avisar`: para onde voltar ao fechar. */
  fecharHref: string;
  /** Página de detalhe (link direto) do mesmo agendamento. */
  paginaHref: string;
  children: React.ReactNode;
}

/**
 * Gaveta lateral (tela cheia no celular). Usa <dialog> nativo com showModal(): foco preso, Esc e retorno do foco.
 * A URL é a fonte da verdade: fechar faz `replace` para o painel sem `?ag=`.
 */
export function GavetaAgendamento({ fecharHref, paginaHref, children }: Props) {
  const ref = useRef<HTMLDialogElement>(null);
  const router = useRouter();
  const desmontando = useRef(false);

  useEffect(() => {
    const d = ref.current;
    desmontando.current = false;
    if (d && !d.open) d.showModal();
    return () => {
      desmontando.current = true;
      if (d?.open) d.close();
    };
  }, []);

  return (
    <dialog
      ref={ref}
      aria-label="Detalhes do agendamento"
      className="m-0 ml-auto h-dvh max-h-none w-full max-w-xl overflow-y-auto overscroll-contain bg-slate-50 p-0 text-slate-900 shadow-2xl backdrop:bg-black/40"
      onCancel={(e) => {
        // Esc dentro de um diálogo aninhado (confirmar, reagendar, avisar...) não deve fechar a gaveta
        if (ref.current?.querySelector('[role="dialog"]')) e.preventDefault();
      }}
      onClose={() => {
        // ignora o aviso atrasado do close() do Strict Mode (dev): a janela já foi reaberta
        if (!desmontando.current && !ref.current?.open) router.replace(fecharHref, { scroll: false });
      }}
      onClick={(e) => {
        if (e.target === ref.current) ref.current?.close();
      }}
    >
      <div className="sticky top-0 z-10 flex items-center justify-between gap-3 border-b border-slate-200 bg-white px-4 py-2.5">
        <span className="text-sm font-semibold text-slate-700">Agendamento</span>
        <div className="flex items-center gap-3">
          <a href={paginaHref} className="rounded text-sm font-medium text-primaria underline-offset-2 hover:underline focus-visible:outline-2 focus-visible:outline-primaria">
            Abrir em página
          </a>
          <button
            type="button"
            onClick={() => ref.current?.close()}
            className="rounded-lg border border-slate-300 px-3 py-1.5 text-sm font-semibold text-slate-700 hover:bg-slate-100"
          >
            Fechar
          </button>
        </div>
      </div>
      <div className="space-y-6 p-4">{children}</div>
    </dialog>
  );
}
