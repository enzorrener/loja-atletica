import Link from "next/link";
import { exigirAtletica } from "@/lib/atletica";
import { Rodape } from "@/components/rodape";

export default async function LojaLayout({ children, params }: LayoutProps<"/[slug]">) {
  const { slug } = await params;
  const atletica = await exigirAtletica(slug);

  return (
    <div className="flex min-h-dvh flex-col">
      <header className="sticky top-0 z-20 border-b border-slate-200 bg-white/95 backdrop-blur">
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
        </div>
      </header>
      <main className="mx-auto w-full max-w-3xl flex-1 px-4 py-5">{children}</main>
      <Rodape slug={atletica.slug} />
    </div>
  );
}
