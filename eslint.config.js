import tseslint from "typescript-eslint";

// Gate (b): complexidade ciclomática por função <= 10 (substitui o CRAP).
// Limite protegido por CODEOWNERS: não alterar para fazer o gate passar.
export default tseslint.config({
  files: ["src/**/*.{ts,tsx}"],
  languageOptions: {
    parser: tseslint.parser,
  },
  rules: {
    complexity: ["error", { max: 10 }],
  },
});
