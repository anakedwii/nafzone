import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  images: {
    unoptimized: true,
  },
  serverExternalPackages: ["mongodb", "@aws-sdk/client-s3", "pdfkit"],
};

export default nextConfig;
