import type { NextConfig } from "next";

// No GitHub Pages o site fica em uma subpasta (ex.: /site-vitor-vianna); o workflow define isso.
const basePath = process.env.NEXT_PUBLIC_BASE_PATH || undefined;

const nextConfig: NextConfig = {
  // Site estático: `npm run build` gera a pasta `out/`, pronta para qualquer hospedagem.
  output: "export",
  basePath,
  images: {
    // Sem servidor de otimização no export estático; as fotos já vêm em WebP leve.
    unoptimized: true,
  },
  turbopack: {
    rules: {
      "*.css": {
        loaders: ["@tailwindcss/turbopack"],
        as: "*.css",
      },
    },
  },
};

export default nextConfig;
