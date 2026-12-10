import { formatarReais } from "@/lib/format";

type Item = { id?: string; produtoNome: string; modelo: string; tamanho: string; quantidade: number; precoUnitarioCentavos?: number };

export function ResumoItens({ itens, totalCentavos }: { itens: Item[]; totalCentavos?: number }) {
  return (
    <div className="flex flex-col gap-2">
      <ul className="flex flex-col divide-y divide-slate-100">
        {itens.map((i, idx) => (
          <li key={i.id ?? idx} className="flex items-start justify-between gap-3 py-2 text-sm">
            <div className="min-w-0">
              <p className="font-medium">
                {i.quantidade}x {i.produtoNome}
              </p>
              <p className="text-xs text-slate-500">
                {i.modelo} · {i.tamanho}
              </p>
            </div>
            {i.precoUnitarioCentavos !== undefined && (
              <span className="shrink-0 font-medium">{formatarReais(i.precoUnitarioCentavos * i.quantidade)}</span>
            )}
          </li>
        ))}
      </ul>
      {totalCentavos !== undefined && (
        <div className="flex items-center justify-between border-t border-slate-200 pt-3">
          <span className="text-slate-600">Total</span>
          <span className="text-lg font-bold">{formatarReais(totalCentavos)}</span>
        </div>
      )}
    </div>
  );
}
