"use client";
import Link from "next/link";
import { resumoCarrinho, useCarrinho } from "@/lib/carrinho";
import { formatarReais } from "@/lib/format";

/** Barra fixa no rodapé da tela (celular) com o resumo do carrinho. */
export function BarraCarrinho({ slug }: { slug: string }) {
  const { quantidade, totalCentavos } = resumoCarrinho(useCarrinho(slug));
  if (quantidade === 0) return null;
  return (
    <div className="fixed inset-x-0 bottom-0 z-30 border-t border-slate-200 bg-superficie/95 px-4 pt-3 pb-[max(0.75rem,env(safe-area-inset-bottom))] backdrop-blur">
      <div className="mx-auto flex max-w-3xl items-center justify-between gap-3">
        <div className="text-sm leading-tight">
          <p className="text-slate-600">
            {quantidade} {quantidade === 1 ? "item" : "itens"}
          </p>
          <p className="text-base font-bold">{formatarReais(totalCentavos)}</p>
        </div>
        <Link href={`/${slug}/carrinho`} className="btn-primario flex-1 sm:flex-none sm:px-8">
          Ver carrinho
        </Link>
      </div>
    </div>
  );
}
