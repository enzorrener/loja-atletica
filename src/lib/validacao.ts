// Esquemas zod compartilhados entre formulários e servidor.
import { z } from "zod";
import { apenasDigitos } from "@/lib/format";

export const whatsappSchema = z
  .string()
  .transform(apenasDigitos)
  .refine((d) => /^[1-9]{2}9?\d{8}$/.test(d), "Informe um WhatsApp válido com DDD.");

export const dadosCompradorSchema = z.object({
  nome: z
    .string()
    .trim()
    .min(5, "Informe o nome completo.")
    .max(120, "Nome muito longo.")
    .refine((n) => n.split(/\s+/).length >= 2, "Informe nome e sobrenome."),
  whatsapp: whatsappSchema,
  email: z
    .string()
    .trim()
    .max(160)
    .transform((e) => e.toLowerCase())
    .refine((e) => e === "" || z.email().safeParse(e).success, "E-mail inválido.")
    .transform((e) => (e === "" ? null : e)),
  curso: z.string().trim().min(2, "Informe o curso e o período.").max(120),
});

export const itemCarrinhoSchema = z.object({
  variacaoId: z.string().min(1).max(40),
  quantidade: z.number().int().min(1).max(20),
});

export const itensCarrinhoSchema = z
  .array(itemCarrinhoSchema)
  .min(1, "O carrinho está vazio.")
  .max(30, "Carrinho com itens demais.");

export const consultaPedidoSchema = z.object({
  numero: z
    .string()
    .trim()
    .toUpperCase()
    .min(3, "Informe o número do pedido.")
    .max(20),
  whatsapp: whatsappSchema,
});

export type ItemCarrinhoEntrada = z.infer<typeof itemCarrinhoSchema>;
