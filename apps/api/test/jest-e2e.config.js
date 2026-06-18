/** E2E tests (*.e2e-spec.ts under test/). */
module.exports = {
  moduleFileExtensions: ['js', 'json', 'ts'],
  rootDir: '..',
  testRegex: 'test/.*\\.e2e-spec\\.ts$',
  transform: { '^.+\\.ts$': ['ts-jest', { tsconfig: '<rootDir>/tsconfig.json' }] },
  moduleNameMapper: {
    '^@app/shared-types$': '<rootDir>/../../packages/shared-types/src/index.ts',
  },
  testTimeout: 30000,
};
