/** @type {import('next').NextConfig} */
const nextConfig = {
  eslint: { ignoreDuringBuilds: true },
  images: {
    remotePatterns: [
      { protocol: "https", hostname: "images.unsplash.com" },
      { protocol: "https", hostname: "res.cloudinary.com" },
    ],
  },
  // Three.js ships ESM; transpile R3F packages for the App Router build.
  transpilePackages: ["three", "@react-three/fiber", "@react-three/drei"],
};
export default nextConfig;
