const path = require('node:path')

/**
 * babel-preset-expo only adds its expo-router plugin when `require.resolve`
 * finds expo-router *from the preset's own location*. npm hoists the preset to
 * the repo root but keeps expo-router inside this package, because the web
 * frontend pins a different React, so that lookup fails and the plugin is
 * silently skipped. The bundle then dies on the unresolved require.context
 * inside expo-router, with an error that points at node_modules and names
 * nothing in this app.
 *
 * Adding the plugin explicitly removes the dependency on where npm happened to
 * place things. It is the same plugin instance the preset would have used, so
 * it stays in step with the installed Expo version rather than reimplementing
 * anything, and the preset's own copy — if a future hoist makes that lookup
 * succeed — is idempotent on an already-substituted source.
 */
const { expoRouterBabelPlugin } = require('babel-preset-expo/build/expo-router-plugin')

// The plugin reads the app root from the babel caller, which Metro fills in.
// This is the fallback for any other consumer of this config.
process.env.EXPO_ROUTER_APP_ROOT ??= path.resolve(__dirname, 'app')

module.exports = function (api) {
  api.cache(true)
  return {
    presets: ['babel-preset-expo'],
    plugins: [expoRouterBabelPlugin],
  }
}
