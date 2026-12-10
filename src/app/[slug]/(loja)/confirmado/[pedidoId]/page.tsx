import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import { exigirAtletica } from "@/lib/atletica";
import { buscarPedidoDaLoja } from "@/lib/pedidos";
import { formatarDataHora } from "@/lib/format";
import { ROTULO_FORMA } from "@/lib/status";
import { Etapas } from "@/components/loja/etapas";
import { ResumoItens } from "@/components/loja/resumo-itens";
import { IconeCheck } from "@/components/icones";

export default async function ConfirmadoPage({ params }: PageProps<"/[slug]/confirmado/[pedidoId]">) {
  const { slug, pedidoId } = await params;
  const atletica = await exigirAtletica(slug);
  const pedido = await buscarPedidoDaLoja(atletica.id, pedidoId);
  if (!pedido) notFound();
  if (pedido.statusPagamento !== "PAGO") redirect(`/${atletica.slug}/pagamento/${pedido.id}`);

  const consulta = `/${atletica.slug}/pedido?numero=${encodeURIComponent(pedido.numero)}`;

  return (
    <div>
      <Etapas atual={3} />
      <div className="mx-auto flex max-w-lg flex-col gap-4">
        <div className="cartao flex flex-col items-center gap-2 py-8 text-center">
          <span className="flex h-16 w-16 items-center justify-center rounded-full bg-green-100 text-green-700">
            <IconeCheck className="h-9 w-9" />
          </span>
          <h1 className="text-xl font-bold">Pagamento confirmado!</h1>
          <p className="text-sm text-slate-600">Guarde o número do seu pedido:</p>
          <p className="rounded-xl bg-slate-100 px-5 py-2 font-mono text-3xl font-bold tracking-wider">{pedido.numero}</p>
          <p className="text-xs text-slate-500">
            {pedido.formaPagamento ? `${ROTULO_FORMA[pedido.formaPagamento]} · ` : ""}
            {formatarDataHora(pedido.pagoEm)}
          </p>
        </div>

        <div className="rounded-2xl border border-blue-200 bg-blue-50 p-4 text-sm text-blue-900">
          <p className="font-semibold">Como funciona a retirada</p>
          <p className="mt-1">
            Os produtos são encomendados ao fornecedor depois que o lote <strong>{pedido.lote.nome}</strong> fecha.
            Quando o lote chegar, a atlética avisa o local e o horário da retirada. Leve o número do pedido.
          </p>
        </div>

        <div className="cartao">
          <h2 className="mb-1 font-bold">Itens</h2>
          <ResumoItens itens={pedido.itens} totalCentavos={pedido.totalCentavos} />
        </div>

        <Link href={consulta} className="btn-primario py-3.5 text-base">
          Consultar meu pedido
        </Link>
        <Link href={`/${atletica.slug}`} className="btn-secundario">
          Voltar à loja
        </Link>
      </div>
    </div>
  );
}
