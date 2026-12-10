import { NextResponse } from "next/server";
import { adminDaRequisicao } from "@/lib/auth";
import { salvarImagem } from "@/lib/upload";

// Recebe uma foto (já reduzida no navegador) e devolve a URL pública.
export async function POST(req: Request) {
  let dados: FormData;
  try {
    dados = await req.formData();
  } catch {
    return NextResponse.json({ erro: "Envio inválido." }, { status: 400 });
  }
  const slug = String(dados.get("slug") ?? "");
  const admin = await adminDaRequisicao(slug);
  if (!admin) return NextResponse.json({ erro: "Sessão expirada. Entre novamente." }, { status: 401 });

  const arquivo = dados.get("arquivo");
  if (!(arquivo instanceof File)) return NextResponse.json({ erro: "Nenhum arquivo enviado." }, { status: 400 });

  try {
    const url = await salvarImagem(arquivo, `${admin.atletica.slug}/produtos`);
    return NextResponse.json({ url });
  } catch (e) {
    return NextResponse.json({ erro: e instanceof Error ? e.message : "Falha no upload." }, { status: 400 });
  }
}
