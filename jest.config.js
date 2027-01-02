module.exports = {
  preset: 'jest-expo',
  resolver: 'react-native-reanimated/jest/resolver.js',
  setupFiles: ['<rootDir>/jest.setup.js'],
  moduleNameMapper: { '^@/(.*)$': '<rootDir>/src/$1', '^@assets/(.*)$': '<rootDir>/assets/$1' },
  testPathIgnorePatterns: ['/node_modules/', '/design/', '/scripts/', '/supabase/'],
};
