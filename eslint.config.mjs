import ts from '@typescript-eslint/parser'
import vue from 'vue-eslint-parser'

const rules = {
  'no-debugger': 'error',
  'no-cond-assign': 'error',
  'no-constant-binary-expression': 'error',
  'no-duplicate-imports': 'error',
  'no-dupe-keys': 'error',
  'no-dupe-else-if': 'error',
  'no-duplicate-case': 'error',
  'no-fallthrough': 'error',
  'no-unsafe-finally': 'error',
  'no-unsafe-optional-chaining': 'error',
  'no-unreachable': 'error',
  'no-unexpected-multiline': 'error',
  'no-self-assign': 'error',
  'no-sparse-arrays': 'error',
  'no-async-promise-executor': 'error',
  'no-promise-executor-return': ['error', { allowVoid: true }],
  'use-isnan': 'error',
  'valid-typeof': 'error',
}
export default [
  { ignores: ['dist/**', 'node_modules/**', 'public/**'] },
  { files: ['**/*.ts', '**/*.mjs'], languageOptions: { parser: ts }, rules },
  {
    files: ['**/*.vue'],
    languageOptions: { parser: vue, parserOptions: { parser: ts, sourceType: 'module' } },
    rules,
  },
]
