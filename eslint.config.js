import js from '@eslint/js'
import globals from 'globals'
import reactHooks from 'eslint-plugin-react-hooks'
import reactRefresh from 'eslint-plugin-react-refresh'
import tseslint from 'typescript-eslint'
import { defineConfig, globalIgnores } from 'eslint/config'

export default defineConfig([
  globalIgnores(['dist']),
  {
    files: ['**/*.{ts,tsx}'],
    extends: [
      js.configs.recommended,
      tseslint.configs.recommended,
      reactHooks.configs.flat.recommended,
      reactRefresh.configs.vite,
    ],
    languageOptions: {
      ecmaVersion: 2020,
      globals: globals.browser,
      parserOptions: {
        projectService: true,              // give ESLint the types of TypeScript (know what returns Promise)
        tsconfigRootDir: import.meta.dirname, // from where starts looking for tsconfig
      },
    },
    rules: {
      '@typescript-eslint/no-floating-promises': 'error', // every Promise must be awaited, caught or explicitly void-ed
    },
  },
  {
    // shadcn/ui files export their variants next to the component by design; the rule only affects hot reload in dev
    files: ['src/components/ui/**/*.{ts,tsx}'],
    rules: {
      'react-refresh/only-export-components': 'off',
    },
  },
])
