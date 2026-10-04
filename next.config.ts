import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  // Lets other devices on the local network (e.g. the hotspot address) use the dev server's HMR.
  allowedDevOrigins: ["192.168.137.1"],
  images: {
    // Cloudinary resizes and serves images from its CDN; see lib/cloudinary-loader.ts.
    loader: "custom",
    loaderFile: "./lib/cloudinary-loader.ts",
  },
  experimental: {
    serverActions: {
      // Admin image uploads are sent to a Server Action; matches MAX_IMAGE_BYTES plus form overhead.
      bodySizeLimit: "10mb",
    },
  },
};

export default nextConfig;
