import { prisma } from "@/lib/db";
import { exigirAdmin } from "@/lib/auth";
import { Cabecalho, LinkVoltar } from "@/components/admin/ui";
import { FormProduto } from "../form-produto";

export default async function NovoProdutoPage({ params }: PageProps<"/[slug]/admin/produtos/novo">) {
  const { slug } = await params;
  const { atletica } = await exigirAdmin(slug);
  const lotes = await prisma.lote.findMany({ where: { atleticaId: atletica.id }, orderBy: { abreEm: "desc" } });
  const aberto = lotes.find((l) => l.status === "ABERTO") ?? lotes.find((l) => l.status === "RASCUNHO");
  return (
    <>
      <LinkVoltar href={`/${atletica.slug}/admin/produtos`}>Produtos</LinkVoltar>
      <Cabecalho titulo="Novo produto" />
      <FormProduto
        slug={atletica.slug}
        produtoId={null}
        lotes={lotes.map((l) => ({ id: l.id, nome: l.nome }))}
        valores={{ nome: "", descricao: "", precoCentavos: null, loteId: aberto?.id ?? null, ativo: true, fotos: [], variacoes: [] }}
      />
    </>
  );
}
