// ESLint flat config: enforces the code standards from AGENTS.md.
import js from '@eslint/js';
import globals from 'globals';
import importPlugin from 'eslint-plugin-import';
import tseslint from 'typescript-eslint';

const MAX_LINES = 300;
const MAGIC_IGNORE = [-1, 0, 1, 2, 100];

export default tseslint.config(
  // vendor/hub-kit is a copy of the Hub kit, not edited here: its browser code is not linted (its .d.ts is).
  { ignores: ['dist', 'out', 'node_modules', 'desktop', 'mockups', 'coverage', 'scripts/capture-shots/*.mjs', 'vendor/hub-kit/**/*.js'] },
  js.configs.recommended,
  ...tseslint.configs.recommended,
  {
    files: ['**/*.ts'],
    plugins: { import: importPlugin },
    languageOptions: { globals: { ...globals.browser, ...globals.node } },
    settings: { 'import/resolver': { typescript: true } },
    rules: {
      'max-lines': ['error', { max: MAX_LINES, skipBlankLines: true, skipComments: true }],
      'no-duplicate-imports': 'error',
      'import/no-cycle': 'error',
      '@typescript-eslint/no-explicit-any': 'error',
      '@typescript-eslint/explicit-module-boundary-types': 'error',
      '@typescript-eslint/consistent-type-imports': 'error',
      '@typescript-eslint/no-unused-vars': ['error', { argsIgnorePattern: '^_' }],
    },
  },
  {
    // Logic layers: numbers must come from named constants in config/.
    files: ['src/core/**/*.ts', 'src/ui/**/*.ts', 'src/platform/**/*.ts', 'src/utils/**/*.ts', 'src/app/**/*.ts'],
    rules: {
      '@typescript-eslint/no-magic-numbers': [
        'error',
        { ignore: MAGIC_IGNORE, ignoreEnums: true, ignoreReadonlyClassProperties: true, ignoreTypeIndexes: true, ignoreNumericLiteralTypes: true, ignoreDefaultValues: true },
      ],
    },
  },
);
