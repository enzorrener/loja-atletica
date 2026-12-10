"use client";
import { useSyncExternalStore } from "react";
import { IconeLua, IconeSol } from "@/components/icones";

type Tema = "escuro" | "claro";

function temaAtual(): Tema {
  return document.documentElement.getAttribute("data-tema") === "claro" ? "claro" : "escuro";
}

function assinar(callback: () => void) {
  const observador = new MutationObserver(callback);
  observador.observe(document.documentElement, { attributes: true, attributeFilter: ["data-tema"] });
  return () => observador.disconnect();
}

/** Alterna entre modo noturno (padrão) e claro; a escolha fica salva no aparelho. */
export function BotaoTema() {
  const tema = useSyncExternalStore(assinar, temaAtual, () => "escuro" as Tema);
  const proximo: Tema = tema === "escuro" ? "claro" : "escuro";

  function alternar() {
    document.documentElement.setAttribute("data-tema", proximo);
    try {
      window.localStorage.setItem("tema", proximo);
    } catch {
      // Sem localStorage (modo privado): vale só para esta visita.
    }
  }

  return (
    <button
      type="button"
      onClick={alternar}
      aria-label={proximo === "claro" ? "Usar modo claro" : "Usar modo noturno"}
      title={proximo === "claro" ? "Modo claro" : "Modo noturno"}
      className="flex h-11 w-11 items-center justify-center rounded-full text-slate-700 hover:bg-slate-100"
    >
      {tema === "escuro" ? <IconeSol /> : <IconeLua />}
    </button>
  );
}
