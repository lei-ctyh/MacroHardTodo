// The router entry must be imported first: it loads @expo/metro-runtime before
// anything else (required for Fast Refresh on web) and only registers the root
// component here, so route modules such as app/_layout.tsx are not evaluated yet.
import "expo-router/entry";
import "./src/logging/mobileLogger";
// Importing the task module at bundle load time guarantees TaskManager.defineTask
// has run before the JavaScript init phase ends. When the OS launches the app in
// the background for a headless task, no React components (and therefore no
// route modules) are mounted, so definitions imported only from app/_layout.tsx
// would never be registered.
import "./src/sync/backgroundSync";
