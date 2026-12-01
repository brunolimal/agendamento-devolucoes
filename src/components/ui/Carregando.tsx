/** Esqueleto de carregamento (usado pelos loading.tsx). Anunciado a leitores de tela. */
export function Carregando({ rotulo = "Carregando..." }: { rotulo?: string }) {
  return (
    <div role="status" aria-live="polite" aria-busy="true" className="animate-pulse space-y-4">
      <span className="sr-only">{rotulo}</span>
      <div aria-hidden className="h-8 w-2/3 rounded-lg bg-slate-200" />
      <div aria-hidden className="h-24 rounded-xl bg-slate-200" />
      <div aria-hidden className="h-24 rounded-xl bg-slate-200" />
      <div aria-hidden className="h-12 rounded-xl bg-slate-200" />
    </div>
  );
}
