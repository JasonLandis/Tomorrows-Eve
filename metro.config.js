// Learn more https://docs.expo.io/guides/customizing-metro
const { getDefaultConfig } = require("expo/metro-config");

/** @type {import('expo/metro-config').MetroConfig} */
const config = getDefaultConfig(__dirname);

// expo-sqlite's web worker imports a .wasm file, which must resolve for the web bundle to build.
// The COEP/COOP headers from the expo-sqlite web setup docs are intentionally omitted: the app
// doesn't open a SQLite database on web (expo-sqlite/localStorage/install is a no-op there), and
// Cross-Origin-Opener-Policy: same-origin would break the OAuth popup used for Google sign-in.
config.resolver.assetExts.push("wasm");

module.exports = config;
