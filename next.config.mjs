/** @type {import('next').NextConfig} */
const nextConfig = {
  eslint: {
    ignoreDuringBuilds: true,
  },
  typescript: {
    ignoreBuildErrors: true,
  },
  images: {
    unoptimized: true,
  },
  webpack: (config, { isServer }) => {
    if (isServer) {
      // Prevent Next.js from bundling pdf-parse
      config.externals.push("pdf-parse")
    }
    return config
  },
}

export default nextConfig
