"use client";

import { TelaDeErro } from "@/components/ui/TelaDeErro";

export default function ErroPainel({ reset }: { error: Error & { digest?: string }; reset: () => void }) {
  return <TelaDeErro reset={reset} voltarPara="/painel" rotuloVoltar="Voltar ao painel" />;
}
