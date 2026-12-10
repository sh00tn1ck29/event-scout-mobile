module.exports = {
  transform: {
    "^.+\\.[jt]sx?$": ["babel-jest", { presets: ["babel-preset-expo"] }],
  },
  testMatch: ["**/tests/**/*.test.ts"],
};
