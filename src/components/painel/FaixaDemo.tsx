import { demoAtivo } from "@/lib/demo";

/** SPEC §13: faixa no topo de todas as telas enquanto DEMO_MODE=true. */
export function FaixaDemo() {
  if (!demoAtivo()) return null;
  return (
    <div role="note" className="bg-yellow-100 px-4 py-1.5 text-center text-sm font-medium text-yellow-950">
      Ambiente de demonstração: os dados são fictícios e podem ser reiniciados a qualquer momento.
    </div>
  );
}
