import js from '@eslint/js'
import globals from 'globals'
import reactHooks from 'eslint-plugin-react-hooks'
import reactRefresh from 'eslint-plugin-react-refresh'
import { defineConfig, globalIgnores } from 'eslint/config'

export default defineConfig([
  // The backend is its own Node project nested in this repo — don't lint it with
  // the browser-oriented frontend config. Also skip build output and the
  // to-be-deleted scratch folder and the standalone design drafts.
  globalIgnores(['dist', 'booktracker-backend copy', '_to_delete', 'public/directions']),
  {
    files: ['**/*.{js,jsx}'],
    extends: [
      js.configs.recommended,
      reactHooks.configs.flat.recommended,
      reactRefresh.configs.vite,
    ],
    languageOptions: {
      globals: globals.browser,
      parserOptions: { ecmaFeatures: { jsx: true } },
    },
  },
  {
    // Tests, the AI function and the build config run in Node.
    files: ['**/*.test.js', 'api/**/*.js', 'vite.config.js'],
    languageOptions: { globals: { ...globals.browser, ...globals.node } },
  },
])
