import { exigirAtletica } from "@/lib/atletica";
import { Etapas } from "@/components/loja/etapas";
import { Checkout } from "./checkout";

export default async function CarrinhoPage({ params }: PageProps<"/[slug]/carrinho">) {
  const { slug } = await params;
  const atletica = await exigirAtletica(slug);
  return (
    <div>
      <Etapas atual={1} />
      <Checkout slug={atletica.slug} />
    </div>
  );
}
