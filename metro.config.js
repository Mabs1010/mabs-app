const { getDefaultConfig } = require('expo/metro-config');

const config = getDefaultConfig(__dirname);

// zustand ships an ESM build that uses `import.meta` under its "exports"
// field, which Metro's web output can't run (it serves classic scripts).
// For zustand only, skip "exports" so Metro uses its CommonJS build.
// Everything else keeps package exports on: React Native 0.88 needs them
// (for example to find `react-native/asset-registry` for images and fonts).
config.resolver.resolveRequest = (context, moduleName, platform) => {
  if (moduleName === 'zustand' || moduleName.startsWith('zustand/')) {
    return context.resolveRequest({ ...context, unstable_enablePackageExports: false }, moduleName, platform);
  }
  return context.resolveRequest(context, moduleName, platform);
};

module.exports = config;
