/** @type {import('next').NextConfig} */
const nextConfig = {
  reactStrictMode: true,
  // GEMINI_API_KEY is read only inside app/api/analyze/route.ts (a server-only
  // file). It is never referenced from client components, so it can never end
  // up in the browser bundle.
};

export default nextConfig;
