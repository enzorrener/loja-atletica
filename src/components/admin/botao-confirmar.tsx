"use client";
import { useTransition } from "react";

/** Botão que pede confirmação antes de executar uma ação de servidor. */
export function BotaoConfirmar({
  acao,
  mensagem,
  className = "btn-secundario",
  children,
}: {
  acao: () => Promise<unknown>;
  mensagem: string;
  className?: string;
  children: React.ReactNode;
}) {
  const [executando, iniciar] = useTransition();
  return (
    <button
      type="button"
      disabled={executando}
      className={className}
      onClick={() => {
        if (window.confirm(mensagem)) iniciar(async () => void (await acao()));
      }}
    >
      {executando ? "Aguarde..." : children}
    </button>
  );
}
