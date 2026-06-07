# MABS Transportation App

Ghana's fastest growing ride-hailing app.

## Setup

```bash
cd mabs-app
npm install
```

### Android
```bash
npx react-native run-android
```

### iOS
```bash
cd ios && pod install && cd ..
npx react-native run-ios
```

## Required API Keys

1. **Google Maps** — Add your key to `android/app/src/main/AndroidManifest.xml` and `ios/MabsApp/AppDelegate.mm`
2. **Backend API** — Update `API_BASE_URL` in `src/utils/constants.ts`

## Features
- Phone number login with OTP
- Ghana Card & Voter's ID registration
- Live map with nearby drivers
- Bolt-style ride booking flow
- Real-time ride tracking
- Driver info & in-app calling
- Purple & white brand theme
