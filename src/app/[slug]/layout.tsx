import type { CSSProperties } from "react";
import type { Metadata } from "next";
import { buscarAtletica, exigirAtletica } from "@/lib/atletica";

// Todas as telas de uma atlética dependem de dados do banco atualizados.
export const dynamic = "force-dynamic";

export async function generateMetadata({ params }: LayoutProps<"/[slug]">): Promise<Metadata> {
  const { slug } = await params;
  const atletica = await buscarAtletica(slug);
  return { title: atletica ? `Loja ${atletica.nome}` : "Loja da Atlética" };
}

function corSegura(cor: string) {
  return /^#[0-9a-fA-F]{6}$/.test(cor) ? cor : "#15803d";
}

export default async function AtleticaLayout({ children, params }: LayoutProps<"/[slug]">) {
  const { slug } = await params;
  const atletica = await exigirAtletica(slug);
  const estilo = { "--cor-primaria": corSegura(atletica.corPrimaria) } as CSSProperties;

  return (
    <div style={estilo} className="flex flex-1 flex-col">
      {children}
    </div>
  );
}
