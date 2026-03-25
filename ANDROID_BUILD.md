# Building Cleanny for Android

This project uses **Capacitor** to wrap the web app into a native Android app that can be opened in Android Studio.

## Prerequisites (on your local machine)

- Node.js 18+
- Android Studio (latest stable)
- Android SDK (API level 33 or higher)
- Java 17+

## Steps

### 1. Download the project

Download as a ZIP from Replit and unzip it.

### 2. Install dependencies

```bash
npm install
```

### 3. Build the web app

```bash
npm run build
```

This outputs the built web files to `dist/public/`.

### 4. Add the Android platform

```bash
npx cap add android
```

This generates the `android/` folder (a full Android Studio project).

### 5. Sync web assets into Android

```bash
npx cap sync android
```

### 6. Open in Android Studio

```bash
npx cap open android
```

Android Studio will open the `android/` folder as a project.

### 7. Run on a device or emulator

In Android Studio: click **Run** (▶) to build and run on your connected device or emulator.

---

## After every code change

Rebuild and sync:

```bash
npm run build && npx cap sync android
```

Then rebuild in Android Studio (or use **Run** to auto-build and deploy).

---

## Environment variables

The app communicates with the backend server. When running natively, it calls the **deployed** Cleanny backend (the `.replit.app` URL). Make sure your app is published and the `server` block in `capacitor.config.ts` points to the right URL if needed for local dev.

## App details

| Field     | Value              |
|-----------|--------------------|
| App ID    | com.cleanny.app    |
| App Name  | Cleanny            |
| Min SDK   | API 22 (Android 5) |
| Target SDK| API 34 (Android 14)|
