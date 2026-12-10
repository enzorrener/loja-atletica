"use client";
import { enviarSemLimpar } from "@/lib/enviar-sem-limpar";
import { useActionState, useState } from "react";
import Link from "next/link";
import { formatarDataHora, formatarReais, formatarWhatsapp } from "@/lib/format";
import { COR_PAGAMENTO, ROTULO_PAGAMENTO } from "@/lib/status";
import { ResumoItens } from "@/components/loja/resumo-itens";
import { consultarPedidoAcao, type EstadoConsulta } from "../acoes";

export function ConsultaPedido({ slug, numeroInicial }: { slug: string; numeroInicial: string }) {
  const [estado, acao, consultando] = useActionState<EstadoConsulta, FormData>(
    consultarPedidoAcao.bind(null, slug),
    { tipo: "inicial" },
  );
  const [whatsapp, setWhatsapp] = useState("");

  return (
    <div className="flex flex-col gap-4">
      <form onSubmit={(e) => enviarSemLimpar(e, acao)} className="cartao flex flex-col gap-4">
        <div>
          <label htmlFor="numero" className="rotulo">
            Número do pedido
          </label>
          <input
            id="numero"
            name="numero"
            className="campo font-mono uppercase"
            placeholder="Ex.: MED-0001"
            defaultValue={numeroInicial}
            autoCapitalize="characters"
            required
          />
        </div>
        <div>
          <label htmlFor="whatsapp" className="rotulo">
            WhatsApp
          </label>
          <input
            id="whatsapp"
            name="whatsapp"
            type="tel"
            inputMode="numeric"
            autoComplete="tel-national"
            className="campo"
            placeholder="(11) 91234-5678"
            value={whatsapp}
            onChange={(e) => setWhatsapp(formatarWhatsapp(e.target.value))}
            required
          />
        </div>
        {estado.tipo === "erro" && (
          <p className="rounded-xl bg-red-50 p-3 text-sm text-red-700" role="alert">
            {estado.mensagem}
          </p>
        )}
        <button type="submit" disabled={consultando} className="btn-primario py-3.5 text-base">
          {consultando ? "Consultando..." : "Consultar"}
        </button>
      </form>

      {estado.tipo === "encontrado" && (
        <div className="cartao flex flex-col gap-4" aria-live="polite">
          <div className="flex items-start justify-between gap-3">
            <div>
              <p className="font-mono text-xl font-bold">{estado.pedido.numero}</p>
              <p className="text-xs text-slate-500">
                {formatarDataHora(estado.pedido.criadoEm)} · {estado.pedido.loteNome}
              </p>
            </div>
            <span className={`rounded-full px-3 py-1 text-xs font-semibold ${COR_PAGAMENTO[estado.pedido.statusPagamento]}`}>
              {ROTULO_PAGAMENTO[estado.pedido.statusPagamento]}
            </span>
          </div>

          <div className="rounded-xl bg-slate-50 p-3 text-sm">
            <p className="font-semibold">Retirada</p>
            <p className="text-slate-600">
              {estado.pedido.retirado
                ? `Retirado em ${formatarDataHora(estado.pedido.retiradoEm)}.`
                : estado.pedido.statusPagamento === "PAGO"
                  ? "Ainda não retirado. A atlética avisa quando o lote chegar."
                  : "Disponível somente para pedidos pagos."}
            </p>
          </div>

          <ResumoItens itens={estado.pedido.itens} />
          <div className="flex items-center justify-between border-t border-slate-200 pt-3">
            <span className="text-slate-600">Total</span>
            <span className="text-lg font-bold">{formatarReais(estado.pedido.totalCentavos)}</span>
          </div>

          {estado.pedido.pagamentoUrl && (
            <Link href={estado.pedido.pagamentoUrl} className="btn-primario">
              Pagar agora
            </Link>
          )}
        </div>
      )}

      <Link href={`/${slug}`} className="text-center text-sm font-semibold text-primaria">
        Voltar à loja
      </Link>
    </div>
  );
}

