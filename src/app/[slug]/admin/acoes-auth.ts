"use server";
import bcrypt from "bcryptjs";
import { redirect } from "next/navigation";
import { z } from "zod";
import { prisma } from "@/lib/db";
import { buscarAtletica } from "@/lib/atletica";
import { apagarSessao, gravarSessao } from "@/lib/auth";
import { ipCliente, limparTentativas, registrarTentativa } from "@/lib/limite";

// Hash fictício para comparar quando o e-mail não existe (tempo de resposta parecido).
const HASH_FICTICIO = "$2b$12$XKNJwfJk/PSMCxliYEMp7endakozHQpzvrb.xs7tzbJie3ukpYk26";

const loginSchema = z.object({
  email: z.string().trim().toLowerCase().pipe(z.email("E-mail inválido.")),
  senha: z.string().min(1, "Informe a senha.").max(200),
});

export type EstadoLogin = { erro: string | null };

export async function entrarAcao(slug: string, _anterior: EstadoLogin, formData: FormData): Promise<EstadoLogin> {
  const atletica = await buscarAtletica(slug);
  if (!atletica) return { erro: "Atlética não encontrada." };

  const parsed = loginSchema.safeParse({ email: formData.get("email"), senha: formData.get("senha") });
  if (!parsed.success) return { erro: parsed.error.issues[0]?.message ?? "Dados inválidos." };
  const { email, senha } = parsed.data;

  const ip = await ipCliente();
  const chaveEmail = `login:${email}`;
  const okIp = await registrarTentativa(`login-ip:${ip}`, 30, 900);
  const okEmail = await registrarTentativa(chaveEmail, 5, 900);
  if (!okIp || !okEmail) {
    return { erro: "Muitas tentativas. Aguarde 15 minutos e tente novamente." };
  }

  const usuario = await prisma.usuarioAdmin.findUnique({ where: { email } });
  const senhaConfere = await bcrypt.compare(senha, usuario?.senhaHash ?? HASH_FICTICIO);
  if (!usuario || !senhaConfere || usuario.atleticaId !== atletica.id) {
    return { erro: "E-mail ou senha incorretos." };
  }

  await limparTentativas(chaveEmail);
  await gravarSessao(usuario.id, atletica.id);
  redirect(`/${atletica.slug}/admin`);
}

export async function sairAcao(slug: string) {
  await apagarSessao();
  redirect(`/${encodeURIComponent(slug)}/admin/login`);
}
