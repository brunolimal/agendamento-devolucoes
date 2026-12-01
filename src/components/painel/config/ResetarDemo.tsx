"use client";

import { useState } from "react";
import { resetarDemo } from "@/app/painel/actions/demo";
import { PALAVRA_RESET } from "@/lib/demo";
import { btn, campo, Campo, Retorno, useEnvio } from "./ui";

/** Aba "Demonstração": reinicia os dados de exemplo. Exige digitar RESETAR. */
export function ResetarDemo() {
  const [texto, setTexto] = useState("");
  const { pendente, resultado, enviar } = useEnvio();
  const liberado = texto === PALAVRA_RESET && !pendente;

  return (
    <div className="space-y-4 rounded-xl bg-white p-4 shadow-sm ring-1 ring-slate-200">
      <div className="space-y-2">
        <h2 className="text-lg font-semibold">Resetar demonstração</h2>
        <p className="text-sm text-slate-700">
          Apaga <strong>todos</strong> os agendamentos, históricos, mensagens, imagens e configurações (marca, regras, janelas, portes, materiais e textos) e
          recria os dados de exemplo: marca neutra e cerca de 28 agendamentos fictícios em todos os status. Não dá para desfazer.
        </p>
        <p className="text-sm text-slate-600">Não mexe no Google Agenda: eventos que já existirem lá continuam como estão.</p>
      </div>
      <form
        className="space-y-3"
        onSubmit={(e) => {
          e.preventDefault();
          if (!liberado) return;
          void enviar(() => resetarDemo({ confirmacao: texto })).then((r) => {
            if (r.ok) setTexto("");
          });
        }}
      >
        <Campo rotulo={`Para confirmar, digite ${PALAVRA_RESET}`}>
          <input
            className={campo}
            value={texto}
            onChange={(e) => setTexto(e.target.value)}
            autoComplete="off"
            spellCheck={false}
            disabled={pendente}
          />
        </Campo>
        <button type="submit" disabled={!liberado} className={`${btn} bg-red-700 text-white`}>
          {pendente ? "Resetando... pode levar alguns segundos" : "Resetar demo"}
        </button>
        <Retorno resultado={resultado} />
      </form>
    </div>
  );
}
