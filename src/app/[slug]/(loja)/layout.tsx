import Link from "next/link";
import { exigirAtletica } from "@/lib/atletica";
import { Rodape } from "@/components/rodape";
import { BotaoCarrinho } from "@/components/loja/botao-carrinho";
import { BotaoTema } from "@/components/botao-tema";

export default async function LojaLayout({ children, params }: LayoutProps<"/[slug]">) {
  const { slug } = await params;
  const atletica = await exigirAtletica(slug);

  return (
    <div className="flex min-h-dvh flex-col">
      <header className="sticky top-0 z-20 border-b border-slate-200 bg-superficie/95 backdrop-blur">
        <div className="mx-auto flex h-16 w-full max-w-3xl items-center justify-between gap-3 px-4">
          <Link href={`/${atletica.slug}`} className="flex min-w-0 items-center gap-3">
            {atletica.logoUrl ? (
              // eslint-disable-next-line @next/next/no-img-element
              <img src={atletica.logoUrl} alt="" className="h-10 w-10 shrink-0 rounded-full object-cover" />
            ) : (
              <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-primaria font-bold text-white">
                {atletica.nome.charAt(0)}
              </span>
            )}
            <span className="truncate text-base font-bold">{atletica.nome}</span>
          </Link>
          <nav className="flex shrink-0 items-center gap-1">
            <Link
              href={`/${atletica.slug}/pedido`}
              className="hidden rounded-full px-3 py-2 text-sm font-medium text-slate-700 hover:bg-slate-100 sm:block"
            >
              Meu pedido
            </Link>
            <BotaoTema />
            <BotaoCarrinho slug={atletica.slug} />
          </nav>
        </div>
      </header>
      <main className="mx-auto w-full max-w-3xl flex-1 px-4 py-5">{children}</main>
      <Rodape slug={atletica.slug} />
    </div>
  );
}
