import { Redirect } from 'expo-router'

/**
 * The app has no landing page of its own: the auth gate in the root layout
 * decides between the tabs and the login flow, so the index just points at
 * the default tab and lets that redirect happen.
 */
export default function Index() {
  return <Redirect href="/(tabs)/today" />
}
