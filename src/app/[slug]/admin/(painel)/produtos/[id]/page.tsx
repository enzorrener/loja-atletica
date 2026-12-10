import { notFound } from "next/navigation";
import { prisma } from "@/lib/db";
import { exigirAdmin } from "@/lib/auth";
import { Cabecalho, LinkVoltar } from "@/components/admin/ui";
import { FormProduto } from "../form-produto";
import { AcoesProduto } from "./acoes-produto";

export default async function EditarProdutoPage({ params, searchParams }: PageProps<"/[slug]/admin/produtos/[id]">) {
  const { slug, id } = await params;
  const { salvo } = await searchParams;
  const { atletica } = await exigirAdmin(slug);
  const produto = await prisma.produto.findFirst({
    where: { id, atleticaId: atletica.id },
    include: { variacoes: { orderBy: { ordem: "asc" }, include: { itens: { select: { quantidade: true } } } } },
  });
  if (!produto) notFound();
  const lotes = await prisma.lote.findMany({ where: { atleticaId: atletica.id }, orderBy: { abreEm: "desc" } });
  const temVendas = produto.variacoes.some((v) => v.itens.length > 0);

  return (
    <>
      <LinkVoltar href={`/${atletica.slug}/admin/produtos`}>Produtos</LinkVoltar>
      <Cabecalho titulo={produto.nome}>
        <AcoesProduto slug={atletica.slug} produtoId={produto.id} ativo={produto.ativo} temVendas={temVendas} />
      </Cabecalho>
      {salvo && <p className="mb-4 rounded-xl bg-green-50 p-3 text-sm text-green-800">Produto salvo.</p>}
      <FormProduto
        key={produto.atualizadoEm.toISOString()}
        slug={atletica.slug}
        produtoId={produto.id}
        lotes={lotes.map((l) => ({ id: l.id, nome: l.nome }))}
        valores={{
          nome: produto.nome,
          descricao: produto.descricao,
          precoCentavos: produto.precoCentavos,
          loteId: produto.loteId,
          ativo: produto.ativo,
          fotos: produto.fotos,
          variacoes: produto.variacoes.map((v) => ({
            chave: v.id,
            id: v.id,
            modelo: v.modelo,
            tamanho: v.tamanho,
            ativo: v.ativo,
            vendidos: v.itens.reduce((s, i) => s + i.quantidade, 0),
          })),
        }}
      />
    </>
  );
}
