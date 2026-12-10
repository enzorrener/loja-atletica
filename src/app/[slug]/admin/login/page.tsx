import Link from "next/link";
import { redirect } from "next/navigation";
import { exigirAtletica } from "@/lib/atletica";
import { usuarioDaSessao } from "@/lib/auth";
import { BotaoTema } from "@/components/botao-tema";
import { FormLogin } from "./form-login";

export const metadata = { title: "Entrar no painel" };

export default async function LoginPage({ params }: PageProps<"/[slug]/admin/login">) {
  const { slug } = await params;
  const atletica = await exigirAtletica(slug);
  const usuario = await usuarioDaSessao();
  if (usuario?.atleticaId === atletica.id) redirect(`/${atletica.slug}/admin`);

  return (
    <main className="flex min-h-dvh flex-col items-center justify-center gap-6 px-4 py-10">
      <div className="absolute top-3 right-3">
        <BotaoTema />
      </div>
      <div className="flex flex-col items-center gap-3 text-center">
        {atletica.logoUrl && (
          // eslint-disable-next-line @next/next/no-img-element
          <img src={atletica.logoUrl} alt="" className="h-16 w-16 rounded-full object-cover" />
        )}
        <div>
          <h1 className="text-xl font-bold">Painel {atletica.nome}</h1>
          <p className="text-sm text-slate-500">Acesso restrito à diretoria</p>
        </div>
      </div>
      <FormLogin slug={atletica.slug} />
      <Link href={`/${atletica.slug}`} className="text-sm font-semibold text-primaria">
        Ir para a loja
      </Link>
    </main>
  );
}
