"use client";

import { useRouter } from "next/navigation";
import { useEffect } from "react";

/**
 * SPEC §10: atualiza o painel a cada 60 s e mostra o contador no título da aba.
 * `pausado` (gaveta aberta) suspende o refresh para não interromper quem está agindo num agendamento.
 */
export function AtualizaAuto({ pendentes, pausado = false }: { pendentes: number; pausado?: boolean }) {
  const router = useRouter();

  useEffect(() => {
    document.title = pendentes > 0 ? `(${pendentes}) Painel` : "Painel";
  }, [pendentes]);

  useEffect(() => {
    if (pausado) return;
    const t = setInterval(() => router.refresh(), 60_000);
    return () => clearInterval(t);
  }, [router, pausado]);

  return null;
}
