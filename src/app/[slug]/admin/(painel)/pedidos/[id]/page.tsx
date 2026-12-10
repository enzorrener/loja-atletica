import { notFound } from "next/navigation";
import { prisma } from "@/lib/db";
import { exigirAdmin } from "@/lib/auth";
import { apenasDigitos, formatarDataHora, formatarReais, formatarWhatsapp } from "@/lib/format";
import { ROTULO_FORMA, ROTULO_REGISTRO } from "@/lib/status";
import { Cabecalho, LinkVoltar, Selo, SeloPagamento } from "@/components/admin/ui";
import { ResumoItens } from "@/components/loja/resumo-itens";
import { AcoesPedido } from "./acoes-pedido";

const ROTULO_ACAO: Record<string, string> = {
  marcar_pago_manual: "Marcado como pago manualmente",
  marcar_retirado: "Marcado como retirado",
  desfazer_retirada: "Retirada desfeita",
  cancelar_pedido: "Pedido cancelado",
  editar_observacoes: "Observações editadas",
};

export default async function PedidoPage({ params }: PageProps<"/[slug]/admin/pedidos/[id]">) {
  const { slug, id } = await params;
  const { atletica } = await exigirAdmin(slug);
  const pedido = await prisma.pedido.findFirst({
    where: { id, atleticaId: atletica.id },
    include: {
      itens: { orderBy: { produtoNome: "asc" } },
      lote: true,
      pagamentos: { orderBy: { criadoEm: "desc" } },
    },
  });
  if (!pedido) notFound();
  const logs = await prisma.logAdmin.findMany({
    where: { atleticaId: atletica.id, entidade: "Pedido", entidadeId: pedido.id },
    orderBy: { criadoEm: "desc" },
    include: { usuario: { select: { nome: true } } },
  });

  return (
    <>
      <LinkVoltar href={`/${atletica.slug}/admin/pedidos`}>Pedidos</LinkVoltar>
      <Cabecalho titulo={pedido.numero} subtitulo={`${formatarDataHora(pedido.criadoEm)} · ${pedido.lote.nome}`}>
        <SeloPagamento status={pedido.statusPagamento} />
        {pedido.retirado && <Selo cor="bg-blue-50 text-blue-900">Retirado</Selo>}
      </Cabecalho>

      <div className="grid gap-4 lg:grid-cols-[minmax(0,1fr)_minmax(0,22rem)] lg:items-start">
        <div className="flex flex-col gap-4">
          <section className="cartao">
            <h2 className="mb-3 font-bold">Comprador</h2>
            <dl className="grid gap-3 text-sm sm:grid-cols-2">
              <div>
                <dt className="text-slate-500">Nome</dt>
                <dd className="font-medium">{pedido.nomeComprador}</dd>
              </div>
              <div>
                <dt className="text-slate-500">WhatsApp</dt>
                <dd>
                  <a
                    href={`https://wa.me/55${apenasDigitos(pedido.whatsapp)}`}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="font-medium text-primaria"
                  >
                    {formatarWhatsapp(pedido.whatsapp)}
                  </a>
                </dd>
              </div>
              <div>
                <dt className="text-slate-500">E-mail</dt>
                <dd className="font-medium break-all">{pedido.email ?? "-"}</dd>
              </div>
              <div>
                <dt className="text-slate-500">Curso e período</dt>
                <dd className="font-medium">{pedido.curso}</dd>
              </div>
            </dl>
          </section>

          <section className="cartao">
            <h2 className="mb-1 font-bold">Itens</h2>
            <ResumoItens itens={pedido.itens} totalCentavos={pedido.totalCentavos} />
          </section>

          <section className="cartao">
            <h2 className="mb-3 font-bold">Histórico de pagamento</h2>
            {pedido.pagamentos.length === 0 ? (
              <p className="text-sm text-slate-500">Nenhuma tentativa de pagamento.</p>
            ) : (
              <ul className="flex flex-col divide-y divide-slate-200 text-sm">
                {pedido.pagamentos.map((p) => (
                  <li key={p.id} className="flex flex-wrap items-start justify-between gap-2 py-2.5">
                    <div className="min-w-0">
                      <p className="font-medium">
                        {p.metodo ? ROTULO_FORMA[p.metodo] : "-"} ·{" "}
                        {p.provedor === "MOCK" ? "Simulado" : p.provedor === "MANUAL" ? "Manual" : "Mercado Pago"}
                      </p>
                      <p className="text-xs text-slate-500">
                        {formatarDataHora(p.criadoEm)}
                        {p.idExterno && ` · ID ${p.idExterno}`}
                      </p>
                      {p.observacao && <p className="mt-1 text-xs text-slate-600">{p.observacao}</p>}
                    </div>
                    <div className="text-right">
                      <p className="font-semibold tabular-nums">{formatarReais(p.valorCentavos)}</p>
                      <p className="text-xs text-slate-500">{ROTULO_REGISTRO[p.status]}</p>
                    </div>
                  </li>
                ))}
              </ul>
            )}
            {pedido.pagoEm && (
              <p className="mt-2 text-sm text-green-800">
                Confirmado em {formatarDataHora(pedido.pagoEm)}
                {pedido.formaPagamento && ` via ${ROTULO_FORMA[pedido.formaPagamento]}`}.
              </p>
            )}
          </section>

          {logs.length > 0 && (
            <section className="cartao">
              <h2 className="mb-3 font-bold">Ações da diretoria</h2>
              <ul className="flex flex-col gap-2 text-sm">
                {logs.map((l) => (
                  <li key={l.id}>
                    <p className="font-medium">{ROTULO_ACAO[l.acao] ?? l.acao}</p>
                    <p className="text-xs text-slate-500">
                      {l.usuario.nome} · {formatarDataHora(l.criadoEm)}
                    </p>
                  </li>
                ))}
              </ul>
            </section>
          )}
        </div>

        <AcoesPedido
          key={pedido.atualizadoEm.toISOString()}
          slug={atletica.slug}
          pedidoId={pedido.id}
          status={pedido.statusPagamento}
          retirado={pedido.retirado}
          retiradoEm={pedido.retiradoEm?.toISOString() ?? null}
          observacoes={pedido.observacoes ?? ""}
        />
      </div>
    </>
  );
}
