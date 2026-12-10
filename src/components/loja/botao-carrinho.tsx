"use client";
import Link from "next/link";
import { resumoCarrinho, useCarrinho } from "@/lib/carrinho";
import { IconeSacola } from "@/components/icones";

export function BotaoCarrinho({ slug }: { slug: string }) {
  const { quantidade } = resumoCarrinho(useCarrinho(slug));
  return (
    <Link
      href={`/${slug}/carrinho`}
      aria-label={`Carrinho com ${quantidade} itens`}
      className="relative flex h-11 w-11 items-center justify-center rounded-full text-slate-800 hover:bg-slate-100"
    >
      <IconeSacola />
      {quantidade > 0 && (
        <span className="absolute -top-0.5 -right-0.5 flex h-5 min-w-5 items-center justify-center rounded-full bg-primaria px-1 text-[11px] font-bold text-white">
          {quantidade}
        </span>
      )}
    </Link>
  );
}
