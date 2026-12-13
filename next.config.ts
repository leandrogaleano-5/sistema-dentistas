import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  // Sistema interno: todas las pantallas leen datos en vivo, así que no usamos Cache Components.
  cacheComponents: false,
  serverExternalPackages: ["@prisma/client", "pg"],
  experimental: {
    serverActions: { bodySizeLimit: "25mb" }, // radiografías y fotos
    proxyClientMaxBodySize: "25mb",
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
