import { defineConfig, globalIgnores } from "eslint/config";
import nextVitals from "eslint-config-next/core-web-vitals";
import nextTs from "eslint-config-next/typescript";

const eslintConfig = defineConfig([
  ...nextVitals,
  ...nextTs,
  globalIgnores([
    ".next/**",
    "out/**",
    "build/**",
    "next-env.d.ts",
    ".sokudo/**",
    "node_modules/**"
  ]),
  {
    files: ["src/lib/**/*.ts"],
    rules: {
      "no-restricted-syntax": [
        "error",
        {
          selector:
            'Program > ExpressionStatement > CallExpression[callee.name="fetch"]',
          message:
            "fetch() top-level dilarang (TASK-041) — pindahkan ke dalam fungsi async yang dipanggil eksplisit.",
        },
        {
          selector:
            "Program > ExpressionStatement > AwaitExpression > CallExpression[callee.name='fetch']",
          message:
            "fetch() top-level (top-level await) dilarang (TASK-041) — pindahkan ke dalam fungsi async yang dipanggil eksplisit.",
        },
        {
          selector:
            'Program > ExpressionStatement > CallExpression[callee.name="validateEnv"]',
          message:
            "validateEnv() top-level dilarang (TASK-041) — validasi env jalan di instrumentation.ts; service resolve env lazy per-panggil via getter.",
        },
        {
          selector:
            'Program > ExpressionStatement > CallExpression[callee.object.name="AbortSignal"][callee.property.name="timeout"]',
          message:
            "AbortSignal.timeout() top-level dilarang (TASK-041) — buat signal di dalam fungsi per-request.",
        },
        {
          selector:
            'Program > VariableDeclaration > VariableDeclarator[init.type="CallExpression"][init.callee.type="Identifier"][init.callee.name!="createLogger"][init.callee.name!="BigInt"]',
          message:
            "Inisialisasi top-level dari hasil call dilarang (TASK-041) — resolve lazy via getter per-panggil (contoh: getBaseUrl()).",
        },
        {
          selector:
            'Program > ExportNamedDeclaration > VariableDeclaration > VariableDeclarator[init.type="CallExpression"][init.callee.type="Identifier"][init.callee.name!="createLogger"][init.callee.name!="BigInt"]',
          message:
            "Inisialisasi top-level (export) dari hasil call dilarang (TASK-041) — resolve lazy via getter per-panggil (contoh: getBaseUrl()).",
        },
        {
          selector:
            'Program > VariableDeclaration > VariableDeclarator[init.type="NewExpression"][init.callee.name!="Set"][init.callee.name!="Map"][init.callee.name!="RegExp"]',
          message:
            "new X top-level dilarang (TASK-041, cegah new Redis/client eager) — konstruksi di dalam getter lazy per-panggil.",
        },
        {
          selector:
            'Program > ExportNamedDeclaration > VariableDeclaration > VariableDeclarator[init.type="NewExpression"][init.callee.name!="Set"][init.callee.name!="Map"][init.callee.name!="RegExp"]',
          message:
            "new X top-level (export) dilarang (TASK-041, cegah new Redis/client eager) — konstruksi di dalam getter lazy per-panggil.",
        },
      ],
    },
  },
  {
    files: ["src/app/api/**/*.ts", "src/app/**/checkout/**/*.tsx"],
    rules: {
      "no-restricted-syntax": [
        "error",
        {
          selector: "Program > ExpressionStatement > CallExpression[callee.name='fetch']",
          message: "fetch only in handlers/useEffect",
        },
        {
          selector:
            "Program > ExpressionStatement > AwaitExpression > CallExpression[callee.name='fetch']",
          message: "fetch only in handlers/useEffect",
        },
      ],
    },
  },
]);

export default eslintConfig;
