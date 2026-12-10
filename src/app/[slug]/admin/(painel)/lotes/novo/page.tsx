import { exigirAdmin } from "@/lib/auth";
import { paraInputLocal } from "@/lib/datas";
import { Cabecalho, LinkVoltar } from "@/components/admin/ui";
import { FormLote } from "../form-lote";

export default async function NovoLotePage({ params }: PageProps<"/[slug]/admin/lotes/novo">) {
  const { slug } = await params;
  const { atletica } = await exigirAdmin(slug);
  const agora = new Date();
  return (
    <>
      <LinkVoltar href={`/${atletica.slug}/admin/lotes`}>Lotes</LinkVoltar>
      <Cabecalho titulo="Novo lote" />
      <FormLote
        slug={atletica.slug}
        loteId={null}
        valores={{
          nome: "",
          abreEm: paraInputLocal(agora),
          fechaEm: paraInputLocal(new Date(agora.getTime() + 14 * 86400000)),
          status: "RASCUNHO",
        }}
      />
    </>
  );
}
