/** @type {import('next').NextConfig} */
const nextConfig = {
  reactStrictMode: true,
  images: {
    // MVP: images are served as-is (no Next optimization pipeline), so no remote-domain
    // allowlist is consulted. Seed/placeholder images are local SVGs under /public.
    //
    // The previous `remotePatterns: [{ hostname: "**" }]` wildcard was dead config with
    // `unoptimized: true`, and would become an open image proxy the moment optimization
    // is switched on. When that happens, replace it with an explicit allowlist of the
    // image hosts we actually use.
    unoptimized: true,
  },
  eslint: { ignoreDuringBuilds: true },
  typescript: { ignoreBuildErrors: false },
};

export default nextConfig;
