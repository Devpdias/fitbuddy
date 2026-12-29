const { defineConfig } = require('eslint/config');
const expo = require('eslint-config-expo/flat');

module.exports = defineConfig([
  expo,
  { ignores: ['design/**', 'dist/**', 'node_modules/**', '.expo/**', 'supabase/**', 'src/types/database.ts'] },
  {
    files: ['app/**/*.tsx', 'src/**/*.{ts,tsx}'],
    ignores: ['src/**/services/**'],
    rules: {
      'no-restricted-imports': ['error', { paths: [{ name: '@/lib/supabase', message: 'Acesse o Supabase por um arquivo de services.' }] }],
    },
  },
]);
