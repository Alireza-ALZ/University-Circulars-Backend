export default {
  testEnvironment: "node",
  transform: {},
  projects: [
    {
      displayName: "unit",
      testEnvironment: "node",
      testMatch: ["<rootDir>/tests/unit/**/*.test.js"],
      transform: {},
    },
    {
      displayName: "integration",
      testEnvironment: "node",
      testMatch: ["<rootDir>/tests/integration/**/*.test.js"],
      transform: {},
      setupFilesAfterEnv: ["<rootDir>/tests/integration/setup.js"],
      globalSetup: "<rootDir>/tests/integration/global-setup.js",
    },
  ],
};
