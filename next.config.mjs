/** @type {import('next').NextConfig} */
const nextConfig = {
  poweredByHeader: false,
  compress: true,
  reactStrictMode: true,
  productionBrowserSourceMaps: false,
  async redirects() {
    return [
      {
        source: '/:path*',
        has: [{ type: 'host', value: 'gauravspace.com' }],
        destination: 'https://www.gauravspace.com/:path*',
        permanent: true,
      },
    ];
  },
};

export default nextConfig;
