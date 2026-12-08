import { defineConfig } from 'oxlint'

export default defineConfig({
  ignorePatterns: [
    '**/dist/**',
    'coverage/**',
    'vendor/**',
    'test/snapshots/**',
    '.vscode/**',
    'images/**',
    '**/node_modules/**',
    '**/public/**'
  ],
  $schema: './node_modules/oxlint/configuration_schema.json',
  plugins: ['oxc']
})
