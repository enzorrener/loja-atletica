// Seed inicial: atlética Medusa, usuário admin e dados de exemplo.
// Execute com: npx prisma db seed
// É idempotente: pode rodar mais de uma vez sem duplicar dados.
// Com --opcional (usado no build da Vercel), apenas avisa e sai sem erro
// quando SEED_ADMIN_EMAIL ou SEED_ADMIN_PASSWORD não estão definidos.
import "dotenv/config";
import bcrypt from "bcryptjs";
import { PrismaPg } from "@prisma/adapter-pg";
import { PrismaClient } from "../src/generated/prisma/client";

const prisma = new PrismaClient({
  adapter: new PrismaPg({
    connectionString: process.env.DATABASE_URL_UNPOOLED ?? process.env.DATABASE_URL,
  }),
});

const TAMANHOS = ["P", "M", "G", "GG"];

async function main() {
  const email = process.env.SEED_ADMIN_EMAIL?.trim().toLowerCase();
  const senha = process.env.SEED_ADMIN_PASSWORD;
  if (!email || !senha) {
    if (process.argv.includes("--opcional")) {
      console.log("Seed ignorado: SEED_ADMIN_EMAIL/SEED_ADMIN_PASSWORD não definidos.");
      return;
    }
    throw new Error("Defina SEED_ADMIN_EMAIL e SEED_ADMIN_PASSWORD antes de rodar o seed.");
  }
  if (senha.length < 8) {
    throw new Error("SEED_ADMIN_PASSWORD precisa ter pelo menos 8 caracteres.");
  }

  const atletica = await prisma.atletica.upsert({
    where: { slug: "medusa" },
    update: {},
    create: {
      nome: "Atlética Medusa",
      slug: "medusa",
      prefixoPedido: "MED",
      corPrimaria: "#15803d",
      logoUrl: "/exemplos/logo-medusa.svg",
    },
  });

  const senhaHash = await bcrypt.hash(senha, 12);
  await prisma.usuarioAdmin.upsert({
    where: { email },
    update: { senhaHash, atleticaId: atletica.id },
    create: {
      atleticaId: atletica.id,
      nome: "Administrador",
      email,
      senhaHash,
      papel: "ADMIN",
    },
  });

  const jaTemLote = await prisma.lote.count({ where: { atleticaId: atletica.id } });
  if (jaTemLote > 0) {
    console.log("Atlética já possui lotes; dados de exemplo não foram recriados.");
    return;
  }

  const agora = new Date();
  const lote = await prisma.lote.create({
    data: {
      atleticaId: atletica.id,
      nome: "Lote 1 (exemplo)",
      abreEm: agora,
      fechaEm: new Date(agora.getTime() + 14 * 24 * 60 * 60 * 1000),
      status: "ABERTO",
    },
  });

  const produtos = [
    {
      nome: "[EXEMPLO] Camiseta Oficial",
      descricao:
        "Produto de exemplo. Substitua pela camiseta real da atlética.\nAlgodão 100%, estampa frontal.",
      precoCentavos: 6990,
      fotos: ["/exemplos/camiseta.svg"],
      variacoes: [
        ...TAMANHOS.map((t) => ({ modelo: "Tradicional", tamanho: t })),
        ...["P", "M", "G"].map((t) => ({ modelo: "Baby Look", tamanho: t })),
      ],
    },
    {
      nome: "[EXEMPLO] Moletom Canguru",
      descricao: "Produto de exemplo. Moletom com capuz e bolso canguru.",
      precoCentavos: 15990,
      fotos: ["/exemplos/moletom.svg"],
      variacoes: TAMANHOS.map((t) => ({ modelo: "Unissex", tamanho: t })),
    },
    {
      nome: "[EXEMPLO] Caneca Personalizada",
      descricao: "Produto de exemplo. Caneca de porcelana 325 ml.",
      precoCentavos: 3990,
      fotos: ["/exemplos/caneca.svg"],
      variacoes: [{ modelo: "Padrão", tamanho: "Único" }],
    },
  ];

  for (const p of produtos) {
    await prisma.produto.create({
      data: {
        atleticaId: atletica.id,
        loteId: lote.id,
        nome: p.nome,
        descricao: p.descricao,
        precoCentavos: p.precoCentavos,
        fotos: p.fotos,
        variacoes: { create: p.variacoes.map((v, i) => ({ ...v, ordem: i })) },
      },
    });
  }

  console.log(`Seed concluído: atlética ${atletica.slug}, admin ${email}, ${produtos.length} produtos.`);
}

main()
  .catch((e) => {
    console.error(e);
    process.exit(1);
  })
  .finally(() => prisma.$disconnect());
