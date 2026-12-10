"use client";
import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { alternarAtivoProdutoAcao, excluirProdutoAcao } from "../acoes";

export function AcoesProduto({ slug, produtoId, ativo, temVendas }: { slug: string; produtoId: string; ativo: boolean; temVendas: boolean }) {
  const router = useRouter();
  const [pendente, iniciar] = useTransition();
  const [erro, setErro] = useState<string | null>(null);
  return (
    <div className="flex flex-wrap items-center gap-2">
      <button
        type="button"
        disabled={pendente}
        className="btn-secundario py-2.5"
        onClick={() =>
          iniciar(async () => {
            await alternarAtivoProdutoAcao(slug, produtoId);
            router.refresh();
          })
        }
      >
        {ativo ? "Desativar" : "Ativar"}
      </button>
      <button
        type="button"
        disabled={pendente || temVendas}
        title={temVendas ? "Produto com vendas: apenas desative" : undefined}
        className="btn-secundario py-2.5 text-red-600"
        onClick={() => {
          if (!window.confirm("Excluir este produto definitivamente?")) return;
          iniciar(async () => {
            const r = await excluirProdutoAcao(slug, produtoId);
            if (!r.ok) return setErro(r.erro ?? "Falha ao excluir.");
            router.push(`/${slug}/admin/produtos`);
          });
        }}
      >
        Excluir
      </button>
      {erro && <p className="w-full text-sm text-red-600">{erro}</p>}
    </div>
  );
}
