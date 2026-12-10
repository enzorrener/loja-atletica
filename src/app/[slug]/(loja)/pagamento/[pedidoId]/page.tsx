import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import { exigirAtletica } from "@/lib/atletica";
import { sincronizarLotes } from "@/lib/lote";
import { buscarPedidoDaLoja } from "@/lib/pedidos";
import { expirarPagamentosVencidos } from "@/lib/pagamentos";
import { modoPagamento } from "@/lib/env";
import { ROTULO_PAGAMENTO } from "@/lib/status";
import { Etapas } from "@/components/loja/etapas";
import { ResumoItens } from "@/components/loja/resumo-itens";
import { PainelPagamento } from "./painel-pagamento";

export default async function PagamentoPage({ params }: PageProps<"/[slug]/pagamento/[pedidoId]">) {
  const { slug, pedidoId } = await params;
  const atletica = await exigirAtletica(slug);
  await sincronizarLotes(atletica.id);
  await expirarPagamentosVencidos(pedidoId);
  const pedido = await buscarPedidoDaLoja(atletica.id, pedidoId);
  if (!pedido) notFound();
  if (pedido.statusPagamento === "PAGO") redirect(`/${atletica.slug}/confirmado/${pedido.id}`);

  const podePagar =
    (pedido.statusPagamento === "PENDENTE" || pedido.statusPagamento === "RECUSADO") &&
    pedido.lote.status === "ABERTO";

  const pendentes = pedido.pagamentos.filter((p) => p.status === "PENDENTE");
  const cobrancaPix = pendentes.find((p) => p.metodo === "PIX");
  const cobrancaCartao = pendentes.find((p) => p.metodo === "CARTAO");
  const serializar = (p: (typeof pendentes)[number] | undefined) =>
    p
      ? {
          id: p.id,
          metodo: p.metodo ?? "PIX",
          provedor: p.provedor,
          pixCopiaECola: p.pixCopiaECola,
          pixQrBase64: p.pixQrBase64,
          checkoutUrl: p.checkoutUrl,
          expiraEm: p.expiraEm?.toISOString() ?? null,
        }
      : null;

  return (
    <div>
      <Etapas atual={2} />
      <div className="flex flex-col gap-5 md:grid md:grid-cols-[1fr_minmax(0,20rem)] md:items-start">
        <section className="flex flex-col gap-4">
          <div>
            <p className="text-sm text-slate-500">Pedido</p>
            <h1 className="text-2xl font-bold">{pedido.numero}</h1>
          </div>

          {podePagar ? (
            <PainelPagamento
              slug={atletica.slug}
              pedidoId={pedido.id}
              totalCentavos={pedido.totalCentavos}
              modo={modoPagamento()}
              recusado={pedido.statusPagamento === "RECUSADO"}
              formaInicial={pedido.formaPagamento}
              cobrancaPix={serializar(cobrancaPix)}
              cobrancaCartao={serializar(cobrancaCartao)}
            />
          ) : (
            <div className="cartao flex flex-col gap-3 text-center">
              <p className="font-semibold">Status: {ROTULO_PAGAMENTO[pedido.statusPagamento]}</p>
              <p className="text-sm text-slate-600">
                Este pedido não pode mais ser pago. Se precisar, faça um novo pedido ou fale com a atlética.
              </p>
              <Link href={`/${atletica.slug}`} className="btn-secundario">
                Voltar à loja
              </Link>
            </div>
          )}
        </section>

        <aside className="cartao">
          <h2 className="mb-1 font-bold">Resumo</h2>
          <ResumoItens itens={pedido.itens} totalCentavos={pedido.totalCentavos} />
        </aside>
      </div>
    </div>
  );
}
