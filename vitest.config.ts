import { defineConfig } from "vitest/config";

// Gate (a): testes de unidade + aceitação, com cobertura.
// Limites protegidos por CODEOWNERS: não alterar para fazer o gate passar.
export default defineConfig({
  test: {
    include: ["tests/**/*.test.ts"],
    coverage: {
      provider: "v8",
      include: ["src/**/*.ts"],
      reporter: ["text", "json", "json-summary", "cobertura"],
      reportsDirectory: "coverage",
      thresholds: {
        lines: 80,
        branches: 80,
        functions: 80,
        statements: 80,
      },
    },
  },
});
