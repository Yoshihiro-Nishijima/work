import path from 'node:path'
import { fileURLToPath } from 'node:url'

import { fixupConfigRules, fixupPluginRules } from '@eslint/compat'
import { FlatCompat } from '@eslint/eslintrc'
import js from '@eslint/js'
import react from 'eslint-plugin-react'
import simpleImportSort from 'eslint-plugin-simple-import-sort'
import globals from 'globals'

const __filename = fileURLToPath(import.meta.url)
const __dirname = path.dirname(__filename)
const compat = new FlatCompat({
  baseDirectory: __dirname,
  recommendedConfig: js.configs.recommended,
  allConfig: js.configs.all
})

export default [...fixupConfigRules(compat.extends(
  'standard-jsx',
  'standard-react',
  'standard-with-typescript',
  'plugin:react/jsx-runtime'
)), {
  plugins: {
    react: fixupPluginRules(react),
    'simple-import-sort': simpleImportSort
  },

  languageOptions: {
    globals: {
      ...globals.browser
    },

    ecmaVersion: 'latest',
    sourceType: 'module',

    parserOptions: {
      project: ['./tsconfig.json']
    }
  },

  rules: {
    'simple-import-sort/imports': 'error',
    'simple-import-sort/exports': 'error'
  }
}, {
  files: ['**/.eslintrc.{js,cjs}'],

  languageOptions: {
    globals: {
      ...globals.node
    },

    ecmaVersion: 5,
    sourceType: 'commonjs'
  }
},
{
  ignores: ['**/vite.config.ts']
}]
