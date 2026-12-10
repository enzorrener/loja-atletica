const ETAPAS = ["Carrinho", "Dados", "Pagamento", "Confirmado"];

/** Indicador de progresso da compra. `atual` começa em 0. */
export function Etapas({ atual }: { atual: number }) {
  return (
    <ol className="mb-5 flex items-center gap-1.5 text-[11px] font-medium sm:text-xs" aria-label="Etapas da compra">
      {ETAPAS.map((nome, i) => (
        <li key={nome} className="flex flex-1 flex-col gap-1.5">
          <span className={`h-1.5 rounded-full ${i <= atual ? "bg-primaria" : "bg-slate-200"}`} />
          <span className={i === atual ? "text-slate-900" : "text-slate-500"} aria-current={i === atual ? "step" : undefined}>
            {nome}
          </span>
        </li>
      ))}
    </ol>
  );
}
