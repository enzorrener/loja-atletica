import Link from "next/link";
import { prisma } from "@/lib/db";
import { exigirAdmin } from "@/lib/auth";
import { formatarDataHora } from "@/lib/format";
import { Cabecalho, SeloLote, Vazio } from "@/components/admin/ui";
import { IconeMais } from "@/components/icones";

export default async function LotesPage({ params }: PageProps<"/[slug]/admin/lotes">) {
  const { slug } = await params;
  const { atletica } = await exigirAdmin(slug);
  const lotes = await prisma.lote.findMany({
    where: { atleticaId: atletica.id },
    orderBy: { abreEm: "desc" },
    include: { _count: { select: { pedidos: true, produtos: true } } },
  });
  const pagos = await prisma.pedido.groupBy({
    by: ["loteId"],
    where: { atleticaId: atletica.id, statusPagamento: "PAGO" },
    _count: true,
  });

  return (
    <>
      <Cabecalho titulo="Lotes" subtitulo="Períodos de venda. Só um lote pode estar aberto por vez.">
        <Link href={`/${atletica.slug}/admin/lotes/novo`} className="btn-primario">
          <IconeMais /> Novo lote
        </Link>
      </Cabecalho>
      {lotes.length === 0 ? (
        <Vazio>Nenhum lote cadastrado.</Vazio>
      ) : (
        <ul className="grid gap-3 md:grid-cols-2">
          {lotes.map((l) => (
            <li key={l.id}>
              <Link href={`/${atletica.slug}/admin/lotes/${l.id}`} className="cartao flex flex-col gap-2 hover:border-slate-300">
                <div className="flex items-start justify-between gap-2">
                  <h2 className="font-bold">{l.nome}</h2>
                  <SeloLote status={l.status} />
                </div>
                <p className="text-sm text-slate-500">
                  {formatarDataHora(l.abreEm)} até {formatarDataHora(l.fechaEm)}
                </p>
                <p className="text-sm text-slate-600">
                  {l._count.produtos} produto(s) · {l._count.pedidos} pedido(s) ·{" "}
                  {pagos.find((p) => p.loteId === l.id)?._count ?? 0} pago(s)
                </p>
              </Link>
            </li>
          ))}
        </ul>
      )}
    </>
  );
}
