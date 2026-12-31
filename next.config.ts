import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  turbopack: {
    root: __dirname,
  },
  // Überraschungsseite samt Song nicht in Suchmaschinen aufnehmen
  async headers() {
    return [
      {
        source: "/natalie/:path*",
        headers: [{ key: "X-Robots-Tag", value: "noindex, nofollow" }],
      },
    ];
  },
};

export default nextConfig;
