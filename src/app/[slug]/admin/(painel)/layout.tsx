import { exigirAdmin } from "@/lib/auth";
import { sincronizarLotes } from "@/lib/lote";
import { MenuCelular, MenuLateral } from "@/components/admin/menu-admin";

export const metadata = { title: "Painel da atlética" };

export default async function PainelLayout({ children, params }: LayoutProps<"/[slug]/admin">) {
  const { slug } = await params;
  const { usuario, atletica } = await exigirAdmin(slug);
  await sincronizarLotes(atletica.id);
  const props = {
    slug: atletica.slug,
    nomeAtletica: atletica.nome,
    logoUrl: atletica.logoUrl,
    nomeUsuario: usuario.nome,
  };

  return (
    <div className="flex min-h-dvh">
      <MenuLateral {...props} />
      <div className="flex min-w-0 flex-1 flex-col">
        <MenuCelular {...props} />
        <main className="mx-auto w-full max-w-6xl flex-1 px-4 pt-5 pb-28 lg:px-8 lg:py-8">{children}</main>
      </div>
    </div>
  );
}
