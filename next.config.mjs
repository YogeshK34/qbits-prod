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
  // Handle Node.js modules that should be excluded from the browser build
  webpack: (config, { isServer, webpack }) => {
    if (!isServer) {
      // Don't attempt to import these Node.js modules in the browser
      config.resolve.fallback = {
        ...config.resolve.fallback,
        fs: false,
        path: false,
        crypto: false,
        buffer: false,
        stream: false
      };
      
      // Add polyfill for Buffer in the browser
      config.plugins = [
        ...config.plugins,
        new webpack.ProvidePlugin({
          Buffer: ['buffer', 'Buffer'],
        }),
      ];
    }
    return config;
  },
}

export default nextConfig
