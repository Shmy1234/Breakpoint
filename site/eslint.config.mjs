import nextConfig from "eslint-config-next/core-web-vitals";

const config = [
  ...nextConfig,
  {
    ignores: [".next/**", "node_modules/**", "drizzle/**", "data/**", "playwright-report/**", "test-results/**", ".local-pg/**"]
  }
];

export default config;
