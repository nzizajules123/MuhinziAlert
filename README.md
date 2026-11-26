<div align="center">

# 🌱 MuhinziAlert

**Weather alerts, planting advice and an AI farming buddy for Rwandan farmers, in Kinyarwanda, English and French.**

[![Expo SDK 58](https://img.shields.io/badge/Expo-SDK%2058-000020?logo=expo&logoColor=white)](https://docs.expo.dev/versions/v58.0.0/)
[![React Native 0.88](https://img.shields.io/badge/React%20Native-0.88-61DAFB?logo=react&logoColor=black)](https://reactnative.dev/)
[![TypeScript](https://img.shields.io/badge/TypeScript-6.0-3178C6?logo=typescript&logoColor=white)](https://www.typescriptlang.org/)
[![Platform](https://img.shields.io/badge/platform-Android%20%7C%20iOS%20%7C%20Web-2E7D32)](#-getting-started)
[![USSD](https://img.shields.io/badge/USSD-*384*7507%23-F28C28)](#-ussd-for-basic-phones)
[![Gemini](https://img.shields.io/badge/AI-Gemini%20Live-8E75B2?logo=googlegemini&logoColor=white)](https://ai.google.dev/)
[![License: MIT](https://img.shields.io/badge/license-MIT-blue.svg)](./LICENSE)

</div>

---

MuhinziAlert ("farmer alert") helps smallholder farmers in Rwanda know **when to plant, when to protect their crops, and what to do this week**, based on the live forecast for their own district. It works on smartphones through the mobile app, and on any basic phone through a USSD code, with SMS rain warnings.

## ✨ Features

| | |
|---|---|
| 🌦️ **Live forecast** | 7-day forecast for the farmer's district (Open-Meteo), rain chance, rainfall and temperature |
| 🌱 **Planting readiness** | A 0–100 score from soil moisture, rain and season, plus Rwanda's 5 agro-climatic zones |
| 🔔 **Real alerts** | Heavy rain, dry spells, disease risk and good planting windows, generated from the actual forecast |
| 🤖 **AI farming buddy ("Muhinzi")** | A friendly assistant that knows the farm, crops, forecast and calendar, and remembers what the farmer told it |
| 🎙️ **Live voice calls** | Talk naturally and get spoken answers within about a second (Gemini Live), with captions and the ability to interrupt |
| 📅 **Farm calendar** | Tasks with phone reminders; the AI can add, move or complete tasks and **plan the whole week** around the weather |
| 📲 **Notifications and badge** | Background weather checks, task reminders, a morning briefing and an unread count on the app icon |
| 📞 **USSD for basic phones** | Register a farm and get weather and tips with no internet or smartphone |
| 💬 **SMS rain warnings** | Automatic texts to registered farmers before heavy rain |
| 🌍 **3 languages** | Kinyarwanda, English, Français |
| 🌙 **Dark mode** | System, Light or Dark |

## 🏗️ Architecture

```
┌─────────────────────────┐        ┌──────────────────────────────────┐
│  Mobile app (Expo)      │  HTTPS │  Backend (Node, Railway)          │
│  • Home / Crops /       │ ─────► │  • /ai/*   Gemini + voice proxy   │──► Gemini API / Gemini Live
│    Calendar / Alerts /  │        │  • /ussd   USSD menus             │──► ElevenLabs (optional voice)
│    Settings             │        │  • /sms/*  welcome + rain SMS     │──► Africa's Talking (USSD/SMS)
│  • AI chat + Live voice │        │  • rain-alert job (every 3 h)     │
└───────────┬─────────────┘        └───────────────┬──────────────────┘
            │                                      │
            └────────────►  Firebase Firestore  ◄──┘   (shared `farmers` records)
```

- **API keys stay on the server.** The app never contains Gemini, ElevenLabs or Africa's Talking keys; Live voice uses short-lived, single-use tokens issued by the backend.
- **Works offline.** When the AI can't be reached, the app answers from the cached forecast and a built-in rule-based planner.

## 🧰 Tech stack

- **App:** Expo SDK 58, React Native 0.88, React 19, TypeScript, Expo Router, expo-notifications, expo-background-task, react-native-audio-api
- **AI:** Google Gemini (chat, planning, speech-to-text, text-to-speech "Kore", Live speech-to-speech), optional ElevenLabs voice
- **Data:** Firebase Firestore, Open-Meteo weather API
- **Backend:** Node.js on Railway, Africa's Talking USSD and SMS

## 🚀 Getting started

### Prerequisites
- Node.js 20+ and npm
- For Android builds: Android SDK, JDK 17, CMake 3.31+ (needed on Windows for long native paths)

### 1. Install
```bash
git clone https://github.com/nzizajules123/MuhinziAlert.git
cd MuhinziAlert
npm install
```

### 2. Configure `.env`
Create a `.env` file in the project root (it is git-ignored):

```env
# App → backend (bundled into the app; not secret)
EXPO_PUBLIC_BACKEND_URL=https://your-backend.example.com
EXPO_PUBLIC_APP_KEY=<random string, same as APP_API_KEY>

# Firebase (web config)
EXPO_PUBLIC_FIREBASE_API_KEY=...
EXPO_PUBLIC_FIREBASE_AUTH_DOMAIN=...
EXPO_PUBLIC_FIREBASE_PROJECT_ID=...
EXPO_PUBLIC_FIREBASE_STORAGE_BUCKET=...
EXPO_PUBLIC_FIREBASE_MESSAGING_SENDER_ID=...
EXPO_PUBLIC_FIREBASE_APP_ID=...
```

### 3. Run
```bash
npx expo start          # dev server (press a = Android, w = web)
npx expo run:android    # native development build (needed for Live voice & notifications)
```

### 4. Checks
```bash
npx tsc --noEmit        # typecheck
npx expo lint           # lint
```

## 🖥️ Backend (`ussd-backend/`)

Run locally with `npm run ussd:start`. In production (Railway) set these **server-only** variables:

| Variable | Purpose |
|---|---|
| `GEMINI_API_KEY` | AI chat, planning, voice and Live tokens |
| `ELEVENLABS_API_KEY`, `ELEVENLABS_VOICE_ID` | Optional ElevenLabs voice (falls back to Gemini "Kore") |
| `APP_API_KEY` | Shared key the app sends in `x-app-key` |
| `ADMIN_API_KEY` | Operator-only routes (free-form SMS, manual alert run) |
| `AFRICASTALKING_API_KEY`, `AFRICASTALKING_USERNAME` | USSD and SMS |
| `EXPO_PUBLIC_FIREBASE_*` | Firestore access |
| `SMS_ALERT_INTERVAL_HOURS` | Heavy-rain SMS check interval (default 3, `0` disables) |

Main routes: `POST /ussd`, `POST /ussd/events`, `POST /ai/generate`, `POST /ai/live-token`, `POST /ai/tts`, `POST /ai/stt`, `GET /ai/status`, `POST /sms/subscribe`, `GET /health`.

## 📞 USSD for basic phones

Dial **`*384*7507#`** to register a farm (province → district → sector → cell → village → crop), then check the weather, planting tips, SMS settings and your profile.

> The code currently runs on the Africa's Talking **sandbox** (web simulator). A live production code is needed for real MTN/Airtel phones.

## 📦 Building an APK

```bash
npx expo prebuild --platform android
cd android
./gradlew assembleRelease -PreactNativeArchitectures=armeabi-v7a,arm64-v8a,x86_64
```

Then sign `android/app/build/outputs/apk/release/app-release.apk` with your release keystore (`zipalign` + `apksigner`). Keep the keystore safe: every update must be signed with the same key.

## 📄 License

Released under the [MIT License](./LICENSE).
