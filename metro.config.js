const { getDefaultConfig } = require('expo/metro-config');

const config = getDefaultConfig(__dirname);

// Some packages (e.g. zustand) ship an ESM build using `import.meta`
// under the "exports" field, which Metro's web output can't run
// since it serves bundles as classic (non-module) scripts.
// Disabling package-exports resolution makes Metro fall back to the
// plain CommonJS build instead.
config.resolver.unstable_enablePackageExports = false;

module.exports = config;
