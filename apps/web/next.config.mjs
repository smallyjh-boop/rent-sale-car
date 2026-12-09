/** @type {import('next').NextConfig} */
const nextConfig = {
  output: 'standalone',
  transpilePackages: ['@repo/ui', '@repo/database', '@repo/api-client', '@repo/shared', '@repo/i18n'],
  experimental: {
    // 受限环境下禁用并行 worker，避免 spawn EPERM
    cpus: 1,
    workerThreads: false,
  },
};
export default nextConfig;
