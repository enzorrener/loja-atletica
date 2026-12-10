"use client";
import { enviarSemLimpar } from "@/lib/enviar-sem-limpar";
import { useActionState } from "react";
import { ROTULO_LOTE } from "@/components/admin/ui";
import { salvarLoteAcao, type EstadoLote } from "./acoes";

type Valores = { nome: string; abreEm: string; fechaEm: string; status: keyof typeof ROTULO_LOTE };

export function FormLote({ slug, loteId, valores }: { slug: string; loteId: string | null; valores: Valores }) {
  const [estado, acao, salvando] = useActionState<EstadoLote, FormData>(salvarLoteAcao.bind(null, slug, loteId), {
    erro: null,
  });
  return (
    <form onSubmit={(e) => enviarSemLimpar(e, acao)} className="cartao flex max-w-xl flex-col gap-4">
      <div>
        <label htmlFor="nome" className="rotulo">
          Nome do lote
        </label>
        <input id="nome" name="nome" className="campo" defaultValue={valores.nome} placeholder="Ex.: Lote 2 - Moletons" required />
      </div>
      <div className="grid gap-4 sm:grid-cols-2">
        <div>
          <label htmlFor="abreEm" className="rotulo">
            Abertura
          </label>
          <input id="abreEm" name="abreEm" type="datetime-local" className="campo" defaultValue={valores.abreEm} required />
        </div>
        <div>
          <label htmlFor="fechaEm" className="rotulo">
            Fechamento
          </label>
          <input id="fechaEm" name="fechaEm" type="datetime-local" className="campo" defaultValue={valores.fechaEm} required />
        </div>
      </div>
      <div>
        <label htmlFor="status" className="rotulo">
          Situação
        </label>
        <select id="status" name="status" className="campo" defaultValue={valores.status}>
          {Object.entries(ROTULO_LOTE).map(([v, r]) => (
            <option key={v} value={v}>
              {r}
            </option>
          ))}
        </select>
        <p className="mt-1 text-xs text-slate-500">
          A loja só vende com o lote &quot;Aberto&quot; e dentro do período. Ele fecha sozinho na data de fechamento.
          Horários de Brasília.
        </p>
      </div>
      {estado.erro && (
        <p className="rounded-xl bg-red-50 p-3 text-sm text-red-700" role="alert">
          {estado.erro}
        </p>
      )}
      <button type="submit" disabled={salvando} className="btn-primario">
        {salvando ? "Salvando..." : "Salvar lote"}
      </button>
    </form>
  );
}

