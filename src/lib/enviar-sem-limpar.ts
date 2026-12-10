import { startTransition } from "react";

/**
 * Envia um formulário pela ação de servidor sem o reset automático de campos
 * do React 19, mantendo o que foi digitado quando a ação devolve um erro.
 */
export function enviarSemLimpar(e: React.FormEvent<HTMLFormElement>, acao: (dados: FormData) => void) {
  e.preventDefault();
  const dados = new FormData(e.currentTarget);
  startTransition(() => acao(dados));
}
