/** @type {import('next').NextConfig} */
const nextConfig = {
  reactStrictMode: true,
  output: "standalone",
  pageExtensions: ["ts", "tsx"],
  // CI runs `npm run typecheck` as its own step right before the build, so it sets
  // SKIP_BUILD_TYPECHECK=1 to skip checking the same code twice. Everywhere else
  // (Docker, local builds) the build still type-checks.
  typescript: { ignoreBuildErrors: process.env.SKIP_BUILD_TYPECHECK === "1" },
  experimental: {
    forceSwcTransforms: true,
    // Put the (small, ~15 KB gzipped) CSS straight into the HTML so the first
    // paint doesn't wait on an extra round trip; mostly matters on mobile networks
    inlineCss: true,
  },
  images: {
    minimumCacheTTL: 86400, // keep a resized picture for a day (default: 1 minute)
    remotePatterns: [
      { protocol: "https", hostname: "buzingbee.com" },
      { protocol: "https", hostname: "api.buzingbee.com" },
      { protocol: "https", hostname: "images.unsplash.com" },
      {
        protocol: "https",
        hostname: "pub-c140e4fa124a41a6b58ef5638192bafc.r2.dev",
      },
    ],
  },
  webpack: (config) => {
    config.module.rules.push({
      test: /\.(mp4|webm|ogg)$/i,
      type: "asset/resource",
    });

    return config;
  },
  async headers() {
    return [
      {
        source: "/:path*",
        headers: [
          { key: "Strict-Transport-Security", value: "max-age=63072000" },
          { key: "X-Frame-Options", value: "SAMEORIGIN" },
          { key: "X-Content-Type-Options", value: "nosniff" },
          { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
        ],
      },
    ];
  },
  async redirects() {
    return [
      {
        source: "/:path*",
        has: [{ type: "host", value: "www.buzingbee.com" }],
        destination: "https://buzingbee.com/:path*",
        permanent: true,
      },
      // removed page; Google may still link to it
      { source: "/shipping-policy", destination: "/terms-and-conditions", permanent: true },
      // retired/duplicate blog URLs Google still shows: pass them (and their ranking) to the closest live page
      ...require("./lib/blogRedirects.json").redirects.map(([from, destination]) => ({ source: `/blog/${from}`, destination, permanent: true })),
    ];
  },
};

module.exports = nextConfig;
