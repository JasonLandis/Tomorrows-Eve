// The web build fails without this file. expo-sqlite's web worker imports a .wasm (WebAssembly) file, and
// Metro follows every import while bundling, even into code that never runs. By default Metro doesn't know
// how to handle .wasm, so it can't resolve the import. Adding "wasm" to assetExts tells Metro to treat it as
// an asset (copied into the build and loaded by URL) instead of as code. The setting applies to all builds,
// but only matters for web: iOS and Android use native SQLite and never import the .wasm file.
//
// The app never actually runs the worker on web: expo-sqlite/localStorage/install does nothing there, so auth
// and settings use the browser's own localStorage. That's why the COEP/COOP headers from expo-sqlite's web
// setup docs are intentionally left out. They aren't needed, and Cross-Origin-Opener-Policy: same-origin
// would break the popup that Google sign-in uses on web.

const { getDefaultConfig } = require("expo/metro-config");

/** @type {import('expo/metro-config').MetroConfig} */
const config = getDefaultConfig(__dirname);

config.resolver.assetExts.push("wasm");

module.exports = config;
