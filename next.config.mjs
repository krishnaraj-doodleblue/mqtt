/** @type {import('next').NextConfig} */
const nextConfig = {
  reactStrictMode: true,
  transpilePackages: ['lucide-react'],
  webpack: (config, { isServer }) => {
    // MQTT.js needs some adjustments for certain environments if necessary, 
    // but usually works fine with standard Next.js configuration.
    return config;
  },
};

export default nextConfig;