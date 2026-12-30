import type { NextConfig } from 'next'

const BACKEND_API_URL = (process.env.BACKEND_API_URL || 'http://127.0.0.1:4100').replace(
  /\/+$/,
  '',
)

const nextConfig: NextConfig = {
  reactStrictMode: true,
  images: {
    unoptimized: true,
  },
  async rewrites() {
    return [
      {
        source: '/api/v1/:path*',
        destination: `${BACKEND_API_URL}/v1/:path*`,
      },
    ]
  },
}

export default nextConfig
