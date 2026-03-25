import type { CapacitorConfig } from "@capacitor/cli";

/**
 * IMPORTANT: When running as a native Android app, the web bundle is loaded
 * locally but API calls must reach the deployed backend.
 *
 * Before running `npx cap sync android`, set VITE_API_BASE in your .env
 * to your deployed Replit URL, e.g.:
 *   VITE_API_BASE=https://your-app.replit.app
 *
 * Then all fetch('/api/...') calls in the frontend will automatically
 * be prefixed with that base URL.
 */

const config: CapacitorConfig = {
  appId: "com.cleanny.app",
  appName: "Cleanny",
  webDir: "dist/public",
  plugins: {
    SplashScreen: {
      launchShowDuration: 1800,
      launchAutoHide: true,
      backgroundColor: "#f0faf5",
      androidSplashResourceName: "splash",
      androidScaleType: "CENTER_CROP",
      showSpinner: false,
    },
    StatusBar: {
      style: "DARK",
      backgroundColor: "#059467",
    },
  },
  android: {
    buildOptions: {
      keystorePath: undefined,
      keystoreAlias: undefined,
    },
  },
};

export default config;
