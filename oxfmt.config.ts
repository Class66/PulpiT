export default {
  $schema: './node_modules/oxfmt/configuration_schema.json',
  semi: false,
  singleQuote: true,
  tabWidth: 2,
  arrowParens: 'avoid',
  bracketSameLine: false,
  trailingComma: 'none',
  printWidth: 80,
  sortPackageJson: false,
  ignorePatterns: [
    '/.vscode',
    '/coverage',
    '/images',
    '/node_modules',
    '**/public',
    '**/dist',
    '*.md',
    '*.lock',
    '*.sh'
  ]
}
