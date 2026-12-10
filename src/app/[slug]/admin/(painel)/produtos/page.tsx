import Link from "next/link";
import { prisma } from "@/lib/db";
import { exigirAdmin } from "@/lib/auth";
import { formatarReais } from "@/lib/format";
import { Cabecalho, Selo, Vazio } from "@/components/admin/ui";
import { SeletorLote } from "@/components/admin/seletor-lote";
import { FotoProduto } from "@/components/loja/foto-produto";
import { IconeMais } from "@/components/icones";

export default async function ProdutosPage({ params, searchParams }: PageProps<"/[slug]/admin/produtos">) {
  const { slug } = await params;
  const { lote } = await searchParams;
  const { atletica } = await exigirAdmin(slug);
  const loteId = typeof lote === "string" ? lote : "";

  const [lotes, produtos] = await Promise.all([
    prisma.lote.findMany({ where: { atleticaId: atletica.id }, orderBy: { abreEm: "desc" } }),
    prisma.produto.findMany({
      where: { atleticaId: atletica.id, ...(loteId ? { loteId } : {}) },
      orderBy: [{ ativo: "desc" }, { criadoEm: "desc" }],
      include: { lote: true, variacoes: { select: { ativo: true } } },
    }),
  ]);

  const vendidos = await prisma.itemPedido.groupBy({
    by: ["produtoId"],
    where: { pedido: { atleticaId: atletica.id, statusPagamento: "PAGO" }, produtoId: { in: produtos.map((p) => p.id) } },
    _sum: { quantidade: true },
  });

  return (
    <>
      <Cabecalho titulo="Produtos">
        <SeletorLote lotes={lotes.map((l) => ({ id: l.id, nome: l.nome }))} atual={loteId} permitirTodos />
        <Link href={`/${atletica.slug}/admin/produtos/novo`} className="btn-primario">
          <IconeMais /> Novo produto
        </Link>
      </Cabecalho>

      {produtos.length === 0 ? (
        <Vazio>Nenhum produto encontrado.</Vazio>
      ) : (
        <ul className="grid gap-3 sm:grid-cols-2 xl:grid-cols-3">
          {produtos.map((p) => {
            const ativas = p.variacoes.filter((v) => v.ativo).length;
            const qtd = vendidos.find((v) => v.produtoId === p.id)?._sum.quantidade ?? 0;
            return (
              <li key={p.id}>
                <Link
                  href={`/${atletica.slug}/admin/produtos/${p.id}`}
                  className={`cartao flex gap-3 p-3 hover:border-slate-300 ${p.ativo ? "" : "opacity-60"}`}
                >
                  <FotoProduto src={p.fotos[0]} alt={p.nome} className="h-20 w-20 shrink-0 rounded-xl" />
                  <div className="flex min-w-0 flex-1 flex-col gap-1">
                    <p className="line-clamp-2 text-sm leading-snug font-semibold">{p.nome}</p>
                    <p className="text-sm font-bold text-primaria">{formatarReais(p.precoCentavos)}</p>
                    <div className="mt-auto flex flex-wrap gap-1">
                      {p.ativo ? <Selo cor="bg-green-100 text-green-800">Ativo</Selo> : <Selo>Inativo</Selo>}
                      <Selo>{p.lote?.nome ?? "Sem lote"}</Selo>
                    </div>
                    <p className="text-xs text-slate-500">
                      {ativas}/{p.variacoes.length} variações ativas · {qtd} vendido(s)
                    </p>
                  </div>
                </Link>
              </li>
            );
          })}
        </ul>
      )}
    </>
  );
}
