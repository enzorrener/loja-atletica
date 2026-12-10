"use client";
import { usePathname, useRouter, useSearchParams } from "next/navigation";

/** Select que troca o parâmetro ?lote= da URL. */
export function SeletorLote({
  lotes,
  atual,
  permitirTodos = false,
}: {
  lotes: { id: string; nome: string }[];
  atual: string;
  permitirTodos?: boolean;
}) {
  const router = useRouter();
  const caminho = usePathname();
  const params = useSearchParams();
  return (
    <select
      aria-label="Lote"
      value={atual}
      onChange={(e) => {
        const p = new URLSearchParams(params.toString());
        if (e.target.value) p.set("lote", e.target.value);
        else p.delete("lote");
        p.delete("pagina");
        router.push(`${caminho}?${p.toString()}`);
      }}
      className="campo w-auto min-w-48 py-2.5 text-sm"
    >
      {permitirTodos && <option value="">Todos os lotes</option>}
      {lotes.map((l) => (
        <option key={l.id} value={l.id}>
          {l.nome}
        </option>
      ))}
    </select>
  );
}
