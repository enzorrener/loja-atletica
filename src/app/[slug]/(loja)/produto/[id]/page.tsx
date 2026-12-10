import Link from "next/link";
import { exigirAtletica } from "@/lib/atletica";
import { buscarLoteAberto } from "@/lib/lote";
import { prisma } from "@/lib/db";
import { IconeVoltar } from "@/components/icones";
import { SeletorProduto } from "./seletor-produto";

export default async function ProdutoPage({ params }: PageProps<"/[slug]/produto/[id]">) {
  const { slug, id } = await params;
  const atletica = await exigirAtletica(slug);
  const lote = await buscarLoteAberto(atletica.id);

  const produto = lote
    ? await prisma.produto.findFirst({
        where: { id, atleticaId: atletica.id, loteId: lote.id, ativo: true },
        include: { variacoes: { orderBy: [{ ordem: "asc" }, { tamanho: "asc" }] } },
      })
    : null;

  const voltar = (
    <Link href={`/${atletica.slug}`} className="-ml-2 inline-flex items-center gap-1 rounded-lg px-2 py-2 text-sm font-medium text-slate-700 hover:bg-slate-100">
      <IconeVoltar /> Produtos
    </Link>
  );

  if (!produto || !produto.variacoes.some((v) => v.ativo)) {
    return (
      <div className="flex flex-col gap-4">
        {voltar}
        <div className="cartao py-10 text-center">
          <h1 className="text-lg font-bold">Produto indisponível</h1>
          <p className="mt-1 text-slate-600">Este produto não está à venda no momento.</p>
        </div>
      </div>
    );
  }

  return (
    <div className="flex flex-col gap-3">
      {voltar}
      <SeletorProduto
        slug={atletica.slug}
        produto={{
          id: produto.id,
          nome: produto.nome,
          descricao: produto.descricao,
          precoCentavos: produto.precoCentavos,
          fotos: produto.fotos,
          variacoes: produto.variacoes.map((v) => ({
            id: v.id,
            modelo: v.modelo,
            tamanho: v.tamanho,
            ativo: v.ativo,
          })),
        }}
      />
    </div>
  );
}
