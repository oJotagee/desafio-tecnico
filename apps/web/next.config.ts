import type { NextConfig } from 'next'

const nextConfig: NextConfig = {
  // Imagem Docker enxuta (apps/web/Dockerfile)
  output: 'standalone',
  images: {
    formats: ['image/avif', 'image/webp'],
  },
  turbopack: {
    rules: {
      '*.css': {
        loaders: ['@tailwindcss/turbopack'],
        as: '*.css',
      },
    },
  },
}

export default nextConfig
