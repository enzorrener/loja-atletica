"use client";
import { enviarSemLimpar } from "@/lib/enviar-sem-limpar";
import { useActionState } from "react";
import { entrarAcao, type EstadoLogin } from "../acoes-auth";

export function FormLogin({ slug }: { slug: string }) {
  const [estado, acao, entrando] = useActionState<EstadoLogin, FormData>(entrarAcao.bind(null, slug), { erro: null });
  return (
    <form onSubmit={(e) => enviarSemLimpar(e, acao)} className="cartao flex w-full max-w-sm flex-col gap-4">
      <div>
        <label htmlFor="email" className="rotulo">
          E-mail
        </label>
        <input id="email" name="email" type="email" autoComplete="username" inputMode="email" className="campo" required />
      </div>
      <div>
        <label htmlFor="senha" className="rotulo">
          Senha
        </label>
        <input id="senha" name="senha" type="password" autoComplete="current-password" className="campo" required />
      </div>
      {estado.erro && (
        <p className="rounded-xl bg-red-50 p-3 text-sm text-red-700" role="alert">
          {estado.erro}
        </p>
      )}
      <button type="submit" disabled={entrando} className="btn-primario py-3.5 text-base">
        {entrando ? "Entrando..." : "Entrar"}
      </button>
    </form>
  );
}

