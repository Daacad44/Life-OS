// Metro has to be told about the monorepo explicitly: by default it only walks
// up from the app folder, so it would miss the root node_modules that npm
// workspaces hoists everything into, and would not watch packages/shared.
const { getDefaultConfig } = require('expo/metro-config')
const path = require('node:path')

const projectRoot = __dirname
const workspaceRoot = path.resolve(projectRoot, '../..')

// Expo Router normally derives this from the project root, which it works out
// from where the bundler was started. In a workspace it can land on the repo
// root instead of this package, and the build then fails on an unresolved
// require.context inside expo-router itself. Setting it explicitly removes the
// guess. It has to happen before getDefaultConfig reads the environment.
process.env.EXPO_ROUTER_APP_ROOT = path.resolve(projectRoot, 'app')

const config = getDefaultConfig(projectRoot)

config.watchFolders = [workspaceRoot]

// npm hoists almost everything to the repo root, so Metro has to be told to
// look there as well as in this package's own node_modules.
config.resolver.nodeModulesPaths = [
  path.resolve(projectRoot, 'node_modules'),
  path.resolve(workspaceRoot, 'node_modules'),
]

module.exports = config
