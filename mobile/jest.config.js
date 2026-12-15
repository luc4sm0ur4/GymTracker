/** @type {import('jest').Config} */
module.exports = {
  preset: 'ts-jest',
  testEnvironment: 'node',
  roots: ['<rootDir>/src'],
  testMatch: ['**/__tests__/**/*.test.ts'],
  setupFilesAfterEnv: ['<rootDir>/src/__tests__/helpers/jestSetup.ts'],
  moduleFileExtensions: ['ts', 'tsx', 'js', 'jsx', 'json'],
  transform: {
    '^.+\\.tsx?$': [
      'ts-jest',
      {
        tsconfig: {
          jsx: 'react-jsx',
          esModuleInterop: true,
        },
      },
    ],
  },
  moduleNameMapper: {
    '^@/(.*)$': '<rootDir>/$1',
    '\\.(wav|mp3|ogg|png|jpg|jpeg|webp|gif|svg)$': '<rootDir>/src/__tests__/helpers/assetMock.js',
    '^expo-sqlite$': '<rootDir>/src/__tests__/helpers/expoSqliteMock.ts',
    '^react-native$': '<rootDir>/src/__tests__/helpers/nativeModulesMock.js',
    '^expo-router$': '<rootDir>/src/__tests__/helpers/nativeModulesMock.js',
    '^@expo/vector-icons$': '<rootDir>/src/__tests__/helpers/nativeModulesMock.js',
    '^expo-file-system(/.*)?$': '<rootDir>/src/__tests__/helpers/nativeModulesMock.js',
    '^expo-document-picker$': '<rootDir>/src/__tests__/helpers/nativeModulesMock.js',
    '^expo-sharing$': '<rootDir>/src/__tests__/helpers/nativeModulesMock.js',
    '^expo-haptics$': '<rootDir>/src/__tests__/helpers/nativeModulesMock.js',
    '^expo-audio$': '<rootDir>/src/__tests__/helpers/nativeModulesMock.js',
    '^expo-av$': '<rootDir>/src/__tests__/helpers/nativeModulesMock.js',
    '^expo-keep-awake$': '<rootDir>/src/__tests__/helpers/nativeModulesMock.js',
    '^expo-notifications$': '<rootDir>/src/__tests__/helpers/nativeModulesMock.js',
  },
  clearMocks: true,
};