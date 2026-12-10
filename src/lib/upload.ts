import "server-only";
import { randomBytes } from "node:crypto";
import { mkdir, writeFile } from "node:fs/promises";
import path from "node:path";
import { put } from "@vercel/blob";

export const TIPOS_IMAGEM: Record<string, string> = {
  "image/jpeg": "jpg",
  "image/png": "png",
  "image/webp": "webp",
};
export const TAMANHO_MAXIMO = 4 * 1024 * 1024; // 4 MB (limite de corpo da Vercel é 4,5 MB)

/**
 * Salva uma imagem e devolve a URL pública.
 * Com BLOB_READ_WRITE_TOKEN usa o Vercel Blob; sem ele (desenvolvimento local)
 * grava em public/uploads.
 */
export async function salvarImagem(arquivo: File, pasta: string): Promise<string> {
  const extensao = TIPOS_IMAGEM[arquivo.type];
  if (!extensao) throw new Error("Formato não aceito. Use JPG, PNG ou WEBP.");
  if (arquivo.size > TAMANHO_MAXIMO) throw new Error("Imagem maior que 4 MB.");

  const nome = `${pasta}/${Date.now()}-${randomBytes(6).toString("hex")}.${extensao}`;

  if (process.env.BLOB_READ_WRITE_TOKEN) {
    const blob = await put(nome, arquivo, { access: "public", contentType: arquivo.type });
    return blob.url;
  }
  if (process.env.VERCEL) {
    throw new Error("Upload indisponível: conecte um Blob Store ao projeto na Vercel.");
  }
  const destino = path.join(process.cwd(), "public", "uploads", nome);
  await mkdir(path.dirname(destino), { recursive: true });
  await writeFile(destino, Buffer.from(await arquivo.arrayBuffer()));
  return `/uploads/${nome}`;
}
