// RESPONSIBILITY: Architectural boundary & hygiene ESLint configuration (Rule 74, Rule 91).
import { createRequire } from 'node:module';

const require = createRequire(import.meta.url);
let tsParser = null;
try {
  tsParser = require('@typescript-eslint/parser');
} catch {
  try {
    tsParser = require('../frontend/node_modules/@typescript-eslint/parser/dist/index.js');
  } catch {
    tsParser = null;
  }
}

export default [
  {
    files: ['src/**/*.ts'],
    ...(tsParser ? { languageOptions: { parser: tsParser, ecmaVersion: 'latest', sourceType: 'module' } } : {}),
    rules: {
      'no-restricted-imports': [
        'error',
        {
          patterns: [
            {
              group: ['../*', './*'],
              message: 'Rule 10: Use strict @/* path aliases instead of relative imports.',
            },
          ],
        },
      ],
      'no-restricted-syntax': [
        'error',
        {
          selector: "MemberExpression[object.name='process'][property.name='env']",
          message: 'Rule 13: Direct process.env reads are forbidden in src/. Use ConfigService.',
        },
        {
          selector: "MemberExpression[object.name='console']",
          message: 'Rule 14: console.* calls are forbidden in src/. Use structured Logger.',
        },
      ],
    },
  },
];
