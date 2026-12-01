import Link from "next/link";

export default function NaoEncontrada() {
  return (
    <main className="mx-auto flex min-h-[60vh] max-w-md flex-col items-center justify-center gap-4 px-4 py-10 text-center">
      <p aria-hidden className="text-5xl font-bold text-primaria">
        404
      </p>
      <h1 className="text-2xl font-bold text-slate-900">Página não encontrada</h1>
      <p className="text-slate-700">O endereço pode estar errado ou o link não vale mais. Confira o link recebido ou volte ao início.</p>
      <Link href="/" className="w-full rounded-xl bg-primaria px-5 py-3 font-semibold text-white sm:w-auto">
        Ir para o início
      </Link>
    </main>
  );
}
