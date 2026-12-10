import { exigirAtletica } from "@/lib/atletica";
import { ConsultaPedido } from "./consulta";

export default async function ConsultarPedidoPage({ params, searchParams }: PageProps<"/[slug]/pedido">) {
  const { slug } = await params;
  const { numero } = await searchParams;
  const atletica = await exigirAtletica(slug);
  return (
    <div className="mx-auto flex max-w-lg flex-col gap-4">
      <div>
        <h1 className="text-xl font-bold">Consultar meu pedido</h1>
        <p className="text-sm text-slate-600">Informe o número do pedido e o WhatsApp usado na compra.</p>
      </div>
      <ConsultaPedido slug={atletica.slug} numeroInicial={typeof numero === "string" ? numero : ""} />
    </div>
  );
}
