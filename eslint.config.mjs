import nextVitals from "eslint-config-next/core-web-vitals";

const config = [
  { ignores: [".next/**", "src/generated/**", "public/assets/**", "archives/**"] },
  ...nextVitals,
];

export default config;
