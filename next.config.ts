import type { NextConfig } from "next";

// Cache Components fica desligado: quase todas as telas dependem de dados
// do banco que precisam estar sempre atualizados (lote aberto, pedidos,
// estoque de variações), então usamos renderização dinâmica por requisição.
const nextConfig: NextConfig = {
  cacheComponents: false,
  turbopack: {
    rules: {
      "*.css": {
        loaders: ["@tailwindcss/turbopack"],
        as: "*.css",
      },
    },
  },
  images: {
    remotePatterns: [
      { protocol: "https", hostname: "*.public.blob.vercel-storage.com" },
    ],
  },
  serverExternalPackages: ["@prisma/client", "pg", "exceljs", "bcryptjs"],
};

export default nextConfig;
