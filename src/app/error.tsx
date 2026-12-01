"use client";

import { TelaDeErro } from "@/components/ui/TelaDeErro";

export default function Erro({ reset }: { error: Error & { digest?: string }; reset: () => void }) {
  return <TelaDeErro reset={reset} />;
}
