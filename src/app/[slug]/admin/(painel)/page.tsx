import Link from "next/link";
import { prisma } from "@/lib/db";
import { exigirAdmin } from "@/lib/auth";
import { buscarLoteAtual } from "@/lib/lote";
import { formatarDataHora, formatarReais } from "@/lib/format";
import { Cabecalho, Metrica, SeloLote, SeloPagamento, Vazio } from "@/components/admin/ui";
import { SeletorLote } from "@/components/admin/seletor-lote";

export default async function DashboardPage({ params, searchParams }: PageProps<"/[slug]/admin">) {
  const { slug } = await params;
  const { lote: loteParam } = await searchParams;
  const { atletica } = await exigirAdmin(slug);

  const lotes = await prisma.lote.findMany({ where: { atleticaId: atletica.id }, orderBy: { abreEm: "desc" } });
  const lote =
    (typeof loteParam === "string" && lotes.find((l) => l.id === loteParam)) || (await buscarLoteAtual(atletica.id));

  if (!lote) {
    return (
      <>
        <Cabecalho titulo="Início" />
        <Vazio>
          Nenhum lote cadastrado ainda.{" "}
          <Link href={`/${atletica.slug}/admin/lotes/novo`} className="font-semibold text-primaria">
            Criar o primeiro lote
          </Link>
        </Vazio>
      </>
    );
  }

  const filtro = { atleticaId: atletica.id, loteId: lote.id };
  const [porStatus, ultimos] = await Promise.all([
    prisma.pedido.groupBy({ by: ["statusPagamento"], where: filtro, _count: true, _sum: { totalCentavos: true } }),
    prisma.pedido.findMany({ where: filtro, orderBy: { criadoEm: "desc" }, take: 8 }),
  ]);
  const contar = (s: string) => porStatus.find((p) => p.statusPagamento === s)?._count ?? 0;
  const total = porStatus.reduce((s, p) => s + p._count, 0);
  const arrecadado = porStatus.find((p) => p.statusPagamento === "PAGO")?._sum.totalCentavos ?? 0;

  return (
    <>
      <Cabecalho titulo="Início" subtitulo={atletica.nome}>
        <SeletorLote lotes={lotes.map((l) => ({ id: l.id, nome: l.nome }))} atual={lote.id} />
      </Cabecalho>

      <div className="mb-4 flex flex-wrap items-center gap-2 text-sm text-slate-600">
        <span className="font-semibold text-slate-900">{lote.nome}</span>
        <SeloLote status={lote.status} />
        <span>até {formatarDataHora(lote.fechaEm)}</span>
      </div>

      <section className="grid grid-cols-2 gap-3 md:grid-cols-3 xl:grid-cols-6">
        <div className="col-span-2 md:col-span-1 xl:col-span-2">
          <Metrica rotulo="Total arrecadado (pagos)" valor={formatarReais(arrecadado)} destaque />
        </div>
        <Metrica rotulo="Pedidos no lote" valor={total} />
        <Metrica rotulo="Pagos" valor={contar("PAGO")} />
        <Metrica rotulo="Aguardando pagamento" valor={contar("PENDENTE") + contar("RECUSADO")} />
        <Metrica rotulo="Cancelados" valor={contar("CANCELADO")} />
      </section>
      {contar("EXPIRADO") > 0 && (
        <p className="mt-2 text-xs text-slate-500">{contar("EXPIRADO")} pedido(s) expiraram sem pagamento.</p>
      )}

      <section className="mt-8">
        <div className="mb-3 flex items-center justify-between">
          <h2 className="text-lg font-bold">Últimos pedidos</h2>
          <Link href={`/${atletica.slug}/admin/pedidos?lote=${lote.id}`} className="text-sm font-semibold text-primaria">
            Ver todos
          </Link>
        </div>
        {ultimos.length === 0 ? (
          <Vazio>Nenhum pedido neste lote ainda.</Vazio>
        ) : (
          <ul className="flex flex-col divide-y divide-slate-200 overflow-hidden rounded-2xl border border-slate-200 bg-superficie">
            {ultimos.map((p) => (
              <li key={p.id}>
                <Link href={`/${atletica.slug}/admin/pedidos/${p.id}`} className="flex items-center justify-between gap-3 px-4 py-3 hover:bg-slate-50">
                  <div className="min-w-0">
                    <p className="truncate text-sm font-semibold">
                      <span className="font-mono">{p.numero}</span> · {p.nomeComprador}
                    </p>
                    <p className="text-xs text-slate-500">{formatarDataHora(p.criadoEm)}</p>
                  </div>
                  <div className="flex shrink-0 flex-col items-end gap-1">
                    <span className="text-sm font-bold tabular-nums">{formatarReais(p.totalCentavos)}</span>
                    <SeloPagamento status={p.statusPagamento} />
                  </div>
                </Link>
              </li>
            ))}
          </ul>
        )}
      </section>
    </>
  );
}
