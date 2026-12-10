"use client";
import { useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { BotaoTema } from "@/components/botao-tema";
import {
  IconeCaixa,
  IconeCasa,
  IconeEtiqueta,
  IconeFechar,
  IconeLista,
  IconeLoja,
  IconeMenu,
  IconeSair,
} from "@/components/icones";
import { sairAcao } from "@/app/[slug]/admin/acoes-auth";

type Props = { slug: string; nomeAtletica: string; logoUrl: string | null; nomeUsuario: string };

function itens(slug: string) {
  const b = `/${slug}/admin`;
  return {
    principais: [
      { href: b, rotulo: "Início", icone: IconeCasa, exato: true },
      { href: `${b}/pedidos`, rotulo: "Pedidos", icone: IconeLista },
      { href: `${b}/produtos`, rotulo: "Produtos", icone: IconeEtiqueta },
      { href: `${b}/lotes`, rotulo: "Lotes", icone: IconeCaixa },
    ],
    extras: [] as { href: string; rotulo: string; icone: typeof IconeCasa; exato?: boolean }[],
  };
}

function useAtivo() {
  const caminho = usePathname();
  return (href: string, exato?: boolean) => (exato ? caminho === href : caminho === href || caminho.startsWith(href + "/"));
}

/** Menu lateral (computador). */
export function MenuLateral({ slug, nomeAtletica, logoUrl, nomeUsuario }: Props) {
  const ativo = useAtivo();
  const { principais, extras } = itens(slug);
  return (
    <aside className="sticky top-0 hidden h-dvh w-60 shrink-0 flex-col border-r border-slate-200 bg-superficie p-4 lg:flex">
      <div className="mb-6 flex items-center gap-3 px-2">
        {logoUrl && (
          // eslint-disable-next-line @next/next/no-img-element
          <img src={logoUrl} alt="" className="h-9 w-9 rounded-full object-cover" />
        )}
        <div className="min-w-0">
          <p className="truncate text-sm font-bold">{nomeAtletica}</p>
          <p className="text-xs text-slate-500">Painel</p>
        </div>
      </div>
      <nav className="flex flex-col gap-1">
        {[...principais, ...extras].map((i) => (
          <Link
            key={i.href}
            href={i.href}
            className={`flex items-center gap-3 rounded-xl px-3 py-2.5 text-sm font-medium transition ${
              ativo(i.href, i.exato) ? "bg-primaria text-white" : "text-slate-700 hover:bg-slate-100"
            }`}
          >
            <i.icone /> {i.rotulo}
          </Link>
        ))}
      </nav>
      <div className="mt-auto flex flex-col gap-1 border-t border-slate-200 pt-4">
        <Link href={`/${slug}`} target="_blank" className="flex items-center gap-3 rounded-xl px-3 py-2.5 text-sm text-slate-700 hover:bg-slate-100">
          <IconeLoja /> Ver loja
        </Link>
        <div className="flex items-center justify-between px-1">
          <span className="truncate px-2 text-xs text-slate-500">{nomeUsuario}</span>
          <BotaoTema />
        </div>
        <form action={sairAcao.bind(null, slug)}>
          <button type="submit" className="flex w-full items-center gap-3 rounded-xl px-3 py-2.5 text-sm text-slate-700 hover:bg-slate-100">
            <IconeSair /> Sair
          </button>
        </form>
      </div>
    </aside>
  );
}

/** Barra superior e menu inferior (celular e tablet). */
export function MenuCelular({ slug, nomeAtletica, logoUrl, nomeUsuario }: Props) {
  const ativo = useAtivo();
  const [aberto, setAberto] = useState(false);
  const { principais, extras } = itens(slug);

  return (
    <>
      <header className="sticky top-0 z-30 flex h-14 items-center justify-between gap-3 border-b border-slate-200 bg-superficie/95 px-4 backdrop-blur lg:hidden">
        <div className="flex min-w-0 items-center gap-2">
          {logoUrl && (
            // eslint-disable-next-line @next/next/no-img-element
            <img src={logoUrl} alt="" className="h-8 w-8 rounded-full object-cover" />
          )}
          <span className="truncate text-sm font-bold">{nomeAtletica}</span>
        </div>
        <BotaoTema />
      </header>

      <nav className="fixed inset-x-0 bottom-0 z-30 grid grid-cols-5 border-t border-slate-200 bg-superficie/95 pb-[env(safe-area-inset-bottom)] backdrop-blur lg:hidden">
        {principais.map((i) => (
          <Link
            key={i.href}
            href={i.href}
            className={`flex flex-col items-center gap-0.5 py-2 text-[11px] font-medium ${
              ativo(i.href, i.exato) ? "text-primaria" : "text-slate-500"
            }`}
          >
            <i.icone className="h-6 w-6" />
            {i.rotulo}
          </Link>
        ))}
        <button
          type="button"
          onClick={() => setAberto(true)}
          className={`flex flex-col items-center gap-0.5 py-2 text-[11px] font-medium ${
            extras.some((i) => ativo(i.href)) ? "text-primaria" : "text-slate-500"
          }`}
        >
          <IconeMenu className="h-6 w-6" />
          Mais
        </button>
      </nav>

      {aberto && (
        <div className="fixed inset-0 z-40 lg:hidden" role="dialog" aria-modal="true" aria-label="Mais opções">
          <button type="button" aria-label="Fechar" className="absolute inset-0 bg-black/50" onClick={() => setAberto(false)} />
          <div className="absolute inset-x-0 bottom-0 flex flex-col gap-1 rounded-t-3xl bg-superficie p-4 pb-[max(1rem,env(safe-area-inset-bottom))]">
            <div className="mb-2 flex items-center justify-between">
              <span className="text-sm text-slate-500">{nomeUsuario}</span>
              <button type="button" aria-label="Fechar" onClick={() => setAberto(false)} className="flex h-10 w-10 items-center justify-center rounded-full hover:bg-slate-100">
                <IconeFechar />
              </button>
            </div>
            {extras.map((i) => (
              <Link key={i.href} href={i.href} onClick={() => setAberto(false)} className="flex items-center gap-3 rounded-xl px-3 py-3 text-base hover:bg-slate-100">
                <i.icone /> {i.rotulo}
              </Link>
            ))}
            <Link href={`/${slug}`} target="_blank" onClick={() => setAberto(false)} className="flex items-center gap-3 rounded-xl px-3 py-3 text-base hover:bg-slate-100">
              <IconeLoja /> Ver loja
            </Link>
            <form action={sairAcao.bind(null, slug)}>
              <button type="submit" className="flex w-full items-center gap-3 rounded-xl px-3 py-3 text-base text-red-600 hover:bg-slate-100">
                <IconeSair /> Sair
              </button>
            </form>
          </div>
        </div>
      )}
    </>
  );
}
