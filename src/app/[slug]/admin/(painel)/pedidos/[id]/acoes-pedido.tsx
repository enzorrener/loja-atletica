"use client";
import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { formatarDataHora } from "@/lib/format";
import { alternarRetiradaAcao, cancelarPedidoAcao, marcarPagoManualAcao, salvarObservacoesAcao } from "../acoes";

type Props = {
  slug: string;
  pedidoId: string;
  status: "PENDENTE" | "PAGO" | "RECUSADO" | "EXPIRADO" | "CANCELADO";
  retirado: boolean;
  retiradoEm: string | null;
  observacoes: string;
};

export function AcoesPedido({ slug, pedidoId, status, retirado, retiradoEm, observacoes }: Props) {
  const router = useRouter();
  const [pendente, iniciar] = useTransition();
  const [erro, setErro] = useState<string | null>(null);
  const [painel, setPainel] = useState<"pago" | "cancelar" | null>(null);
  const [forma, setForma] = useState<"PIX" | "CARTAO">("PIX");
  const [texto, setTexto] = useState("");
  const [obs, setObs] = useState(observacoes);
  const [obsSalva, setObsSalva] = useState(false);

  function executar(fn: () => Promise<{ ok: boolean; erro?: string }>) {
    setErro(null);
    iniciar(async () => {
      const r = await fn();
      if (!r.ok) return setErro(r.erro ?? "Não foi possível concluir.");
      setPainel(null);
      setTexto("");
      router.refresh();
    });
  }

  const podePagar = status !== "PAGO" && status !== "CANCELADO";

  return (
    <aside className="flex flex-col gap-4 lg:sticky lg:top-6">
      <section className="cartao flex flex-col gap-3">
        <h2 className="font-bold">Ações</h2>

        {status === "PAGO" && (
          <button
            type="button"
            disabled={pendente}
            onClick={() => executar(() => alternarRetiradaAcao(slug, pedidoId))}
            className={retirado ? "btn-secundario" : "btn-primario"}
          >
            {retirado ? "Desfazer retirada" : "Marcar como retirado"}
          </button>
        )}
        {retirado && retiradoEm && <p className="-mt-1 text-xs text-slate-500">Retirado em {formatarDataHora(retiradoEm)}</p>}

        {podePagar && painel !== "pago" && (
          <button type="button" onClick={() => setPainel("pago")} className="btn-secundario">
            Marcar como pago manualmente
          </button>
        )}
        {painel === "pago" && (
          <div className="flex flex-col gap-3 rounded-xl bg-slate-50 p-3">
            <div>
              <label htmlFor="forma" className="rotulo">
                Forma de pagamento
              </label>
              <select id="forma" className="campo" value={forma} onChange={(e) => setForma(e.target.value as "PIX" | "CARTAO")}>
                <option value="PIX">Pix</option>
                <option value="CARTAO">Cartão de crédito</option>
              </select>
            </div>
            <div>
              <label htmlFor="obs-pago" className="rotulo">
                Observação (obrigatória)
              </label>
              <textarea id="obs-pago" className="campo min-h-20" value={texto} onChange={(e) => setTexto(e.target.value)} placeholder="Ex.: Pix recebido direto na conta da atlética" />
            </div>
            <div className="grid grid-cols-2 gap-2">
              <button type="button" className="btn-secundario" onClick={() => setPainel(null)}>
                Voltar
              </button>
              <button
                type="button"
                disabled={pendente}
                className="btn-primario"
                onClick={() => executar(() => marcarPagoManualAcao(slug, pedidoId, { forma, observacao: texto }))}
              >
                Confirmar
              </button>
            </div>
          </div>
        )}

        {status !== "CANCELADO" && painel !== "cancelar" && (
          <button type="button" onClick={() => setPainel("cancelar")} className="btn-secundario text-red-600">
            Cancelar pedido
          </button>
        )}
        {painel === "cancelar" && (
          <div className="flex flex-col gap-3 rounded-xl bg-red-50 p-3">
            {status === "PAGO" && (
              <p className="text-sm text-red-700">Este pedido está pago. O estorno ao aluno precisa ser feito à parte.</p>
            )}
            <div>
              <label htmlFor="motivo" className="rotulo">
                Motivo do cancelamento
              </label>
              <textarea id="motivo" className="campo min-h-20" value={texto} onChange={(e) => setTexto(e.target.value)} />
            </div>
            <div className="grid grid-cols-2 gap-2">
              <button type="button" className="btn-secundario" onClick={() => setPainel(null)}>
                Voltar
              </button>
              <button type="button" disabled={pendente} className="btn-perigo" onClick={() => executar(() => cancelarPedidoAcao(slug, pedidoId, texto))}>
                Cancelar pedido
              </button>
            </div>
          </div>
        )}

        {status === "CANCELADO" && <p className="text-sm text-slate-500">Pedido cancelado. Pedidos nunca são apagados.</p>}
        {erro && (
          <p className="rounded-xl bg-red-50 p-3 text-sm text-red-700" role="alert">
            {erro}
          </p>
        )}
      </section>

      <section className="cartao flex flex-col gap-3">
        <label htmlFor="observacoes" className="font-bold">
          Observações
        </label>
        <textarea
          id="observacoes"
          className="campo min-h-28 text-sm"
          value={obs}
          onChange={(e) => {
            setObs(e.target.value);
            setObsSalva(false);
          }}
        />
        <button
          type="button"
          disabled={pendente || obs === observacoes}
          className="btn-secundario"
          onClick={() =>
            iniciar(async () => {
              const r = await salvarObservacoesAcao(slug, pedidoId, obs);
              if (!r.ok) return setErro(r.erro ?? "Falha ao salvar.");
              setObsSalva(true);
              router.refresh();
            })
          }
        >
          {obsSalva ? "Observações salvas" : "Salvar observações"}
        </button>
      </section>
    </aside>
  );
}
