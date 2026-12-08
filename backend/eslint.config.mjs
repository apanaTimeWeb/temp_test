// RESPONSIBILITY: Architectural boundary & hygiene ESLint configuration (Rule 74, Rule 91).
export default [
  {
    files: ['src/**/*.ts'],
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
