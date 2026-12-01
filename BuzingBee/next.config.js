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
      // retired/duplicate blog URLs Google still shows: pass them (and their ranking) to the closest live page
      ...[
        ["power-of-digital-marketing-2026", "/blog/the-power-of-digital-marketing-unlocking-success-in-the-digital-age"],
        ["seo-strategies-2026", "/blog/how-to-generate-more-leads-from-google-search-in-india-a-practical-guide-for-small-businesses-2026"],
        ["ai-revolutionizing-customer-experience", "/blog/how-businesses-can-use-ai-instagram-reels-and-whatsapp-to-generate-customers"],
        ["top-ai-digital-marketing-agency-in-jharkhand-complete-guide-for-businesses-2026", "/blog/best-ai-digital-marketing-agency-in-jharkhand-complete-guide-for-businesses"],
        ["high-converting-ecommerce-store", "/services/shopify-development"],
        ["why-business-needs-mobile-app", "/blog"],
        ["social-media-marketing-trends", "/blog/human-generated-vs-ai-content-in-2026-why-authenticity-wins-more-clients-on-social-media"],
      ].map(([from, destination]) => ({ source: `/blog/${from}`, destination, permanent: true })),
    ];
  },
};

module.exports = nextConfig;
