import { notFound } from "next/navigation";
import { prisma } from "@/lib/db";
import { exigirAdmin } from "@/lib/auth";
import { paraInputLocal } from "@/lib/datas";
import { Cabecalho, LinkVoltar, SeloLote } from "@/components/admin/ui";
import { BotaoConfirmar } from "@/components/admin/botao-confirmar";
import { FormLote } from "../form-lote";
import { excluirLoteAcao, fecharLoteAgoraAcao } from "../acoes";

export default async function EditarLotePage({ params, searchParams }: PageProps<"/[slug]/admin/lotes/[id]">) {
  const { slug, id } = await params;
  const { salvo, erro } = await searchParams;
  const { atletica } = await exigirAdmin(slug);
  const lote = await prisma.lote.findFirst({
    where: { id, atleticaId: atletica.id },
    include: { _count: { select: { pedidos: true, produtos: true } } },
  });
  if (!lote) notFound();

  return (
    <>
      <LinkVoltar href={`/${atletica.slug}/admin/lotes`}>Lotes</LinkVoltar>
      <Cabecalho titulo={lote.nome} subtitulo={`${lote._count.produtos} produto(s) · ${lote._count.pedidos} pedido(s)`}>
        <SeloLote status={lote.status} />
      </Cabecalho>

      {salvo && <p className="mb-4 max-w-xl rounded-xl bg-green-50 p-3 text-sm text-green-800">Lote salvo.</p>}
      {erro === "com-pedidos" && (
        <p className="mb-4 max-w-xl rounded-xl bg-red-50 p-3 text-sm text-red-700">
          Este lote tem pedidos e não pode ser excluído.
        </p>
      )}

      {lote.status === "ABERTO" && (
        <div className="mb-4 flex max-w-xl flex-wrap items-center justify-between gap-3 rounded-2xl border border-amber-200 bg-amber-50 p-4">
          <p className="text-sm text-amber-900">O lote está aberto e vendendo.</p>
          <BotaoConfirmar
            acao={fecharLoteAgoraAcao.bind(null, atletica.slug, lote.id)}
            mensagem="Fechar o lote agora? A loja para de aceitar pedidos imediatamente."
            className="btn-perigo"
          >
            Fechar lote agora
          </BotaoConfirmar>
        </div>
      )}

      <FormLote
        slug={atletica.slug}
        loteId={lote.id}
        valores={{
          nome: lote.nome,
          abreEm: paraInputLocal(lote.abreEm),
          fechaEm: paraInputLocal(lote.fechaEm),
          status: lote.status,
        }}
      />

      {lote._count.pedidos === 0 && (
        <div className="mt-6 max-w-xl">
          <BotaoConfirmar
            acao={excluirLoteAcao.bind(null, atletica.slug, lote.id)}
            mensagem="Excluir este lote? Os produtos dele ficam sem lote."
            className="btn-secundario text-red-600"
          >
            Excluir lote
          </BotaoConfirmar>
        </div>
      )}
    </>
  );
}
