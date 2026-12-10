import "server-only";
import { createHmac, timingSafeEqual } from "node:crypto";
import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { cache } from "react";
import { prisma } from "@/lib/db";
import { buscarAtletica } from "@/lib/atletica";

// Sessão do admin: cookie httpOnly com conteúdo assinado (HMAC-SHA256).
// O usuário é conferido no banco a cada requisição, então apagar o usuário
// encerra o acesso imediatamente.

export const COOKIE_SESSAO = "sessao_admin";
const DURACAO_SEGUNDOS = 60 * 60 * 24 * 7; // 7 dias

type DadosSessao = { u: string; a: string; exp: number };

function segredo() {
  const s = process.env.SESSION_SECRET;
  if (!s || s.length < 32) throw new Error("SESSION_SECRET ausente ou com menos de 32 caracteres.");
  return s;
}

function assinar(conteudo: string) {
  return createHmac("sha256", segredo()).update(conteudo).digest("base64url");
}

export function criarToken(usuarioId: string, atleticaId: string) {
  const dados: DadosSessao = { u: usuarioId, a: atleticaId, exp: Math.floor(Date.now() / 1000) + DURACAO_SEGUNDOS };
  const conteudo = Buffer.from(JSON.stringify(dados)).toString("base64url");
  return `${conteudo}.${assinar(conteudo)}`;
}

function lerToken(token: string | undefined): DadosSessao | null {
  if (!token) return null;
  const [conteudo, assinatura] = token.split(".");
  if (!conteudo || !assinatura) return null;
  const esperada = Buffer.from(assinar(conteudo));
  const recebida = Buffer.from(assinatura);
  if (esperada.length !== recebida.length || !timingSafeEqual(esperada, recebida)) return null;
  try {
    const dados = JSON.parse(Buffer.from(conteudo, "base64url").toString()) as DadosSessao;
    if (!dados.u || !dados.a || dados.exp < Date.now() / 1000) return null;
    return dados;
  } catch {
    return null;
  }
}

export async function gravarSessao(usuarioId: string, atleticaId: string) {
  (await cookies()).set(COOKIE_SESSAO, criarToken(usuarioId, atleticaId), {
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    sameSite: "lax",
    path: "/",
    maxAge: DURACAO_SEGUNDOS,
  });
}

export async function apagarSessao() {
  (await cookies()).delete(COOKIE_SESSAO);
}

/** Usuário logado (ou null), já conferido no banco. */
export const usuarioDaSessao = cache(async () => {
  const dados = lerToken((await cookies()).get(COOKIE_SESSAO)?.value);
  if (!dados) return null;
  const usuario = await prisma.usuarioAdmin.findUnique({
    where: { id: dados.u },
    select: { id: true, nome: true, email: true, papel: true, atleticaId: true },
  });
  if (!usuario || usuario.atleticaId !== dados.a) return null;
  return usuario;
});

/**
 * Exige um admin logado que pertença à atlética do slug.
 * Usar em toda página, ação e rota do painel.
 */
export async function exigirAdmin(slug: string) {
  const atletica = await buscarAtletica(slug);
  if (!atletica) redirect("/");
  const usuario = await usuarioDaSessao();
  if (!usuario || usuario.atleticaId !== atletica.id) redirect(`/${atletica.slug}/admin/login`);
  return { usuario, atletica };
}

/** Versão para rotas de API: devolve null em vez de redirecionar. */
export async function adminDaRequisicao(slug: string) {
  const atletica = await buscarAtletica(slug);
  if (!atletica) return null;
  const usuario = await usuarioDaSessao();
  if (!usuario || usuario.atleticaId !== atletica.id) return null;
  return { usuario, atletica };
}
