// Faster start and smaller bundles. inlineRequires loads each screen's code only when it is first opened.
// Tree shaking is experimental in SDK 54, so it is switched on only for the "optimized" EAS build profile.
const { getDefaultConfig } = require('expo/metro-config');
const config = getDefaultConfig(__dirname);
config.transformer.getTransformOptions = async () => ({
  transform: { inlineRequires: true, experimentalImportSupport: process.env.EXPO_UNSTABLE_TREE_SHAKING === '1' },
});
module.exports = config;
