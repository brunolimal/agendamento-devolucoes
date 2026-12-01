"use client";

import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { useEffect } from "react";

const CHAVE = "painel-abriu-hoje";

/**
 * No celular, a primeira abertura do painel (sem nada na URL) vai para a visão Dia de hoje.
 * Só uma vez por sessão e com `replace`, para o botão Voltar não acumular aberturas.
 */
export function AbreHojeNoCelular() {
  const router = useRouter();
  const pathname = usePathname();
  const params = useSearchParams();

  useEffect(() => {
    if (pathname !== "/painel" || params.size > 0) return;
    if (!window.matchMedia("(max-width: 767px)").matches) return; // só no celular; no computador não gasta a "primeira abertura"
    try {
      if (sessionStorage.getItem(CHAVE)) return;
      sessionStorage.setItem(CHAVE, "1");
    } catch {
      return; // sem sessionStorage (modo privado): não arrisca repetir a troca
    }
    router.replace("/painel?visao=dia", { scroll: false });
  }, [pathname, params, router]);

  return null;
}
