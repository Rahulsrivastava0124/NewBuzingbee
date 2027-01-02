import js from '@eslint/js'
import globals from 'globals'
import reactHooks from 'eslint-plugin-react-hooks'
import reactRefresh from 'eslint-plugin-react-refresh'
import { defineConfig, globalIgnores } from 'eslint/config'

export default defineConfig([
  globalIgnores(['dist', 'src/components/reactbits']),
  {
    files: ['**/*.{js,jsx}'],
    extends: [
      js.configs.recommended,
      reactHooks.configs.flat.recommended,
      reactRefresh.configs.vite,
    ],
    languageOptions: {
      ecmaVersion: 2020,
      globals: globals.browser,
      parserOptions: {
        ecmaVersion: 'latest',
        ecmaFeatures: { jsx: true },
        sourceType: 'module',
      },
    },
    rules: {
      'no-unused-vars': ['error', { varsIgnorePattern: '^[A-Z_]' }],
      'no-restricted-imports': ['error', { paths: [{ name: '@mui/material/TextField', message: 'Use components/TextField: it puts the hint behind a red i (docs/design.md).' }] }],
      // The corners of docs/design.md, and no others
      'no-restricted-syntax': ['error', {
        selector: "Property[key.name='borderRadius'] > Literal:not(:matches([value=0], [value=0.75], [value=1], [value=1.5], [value=999], [value=/^(50%|((0|4px|6px|8px|12px) ?)+)$/]))",
        message: 'Corners are 1.5 for a card, 1 for a control, 0.75 for a badge, "50%" for a circle (docs/design.md).',
      }],
    },
  },
])
