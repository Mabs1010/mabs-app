# MABS · Rides across Ghana

A ride-hailing and vehicle-hire app for **MABS Transportation**, a Ghanaian
transport company. Riders book city trips, hire a vehicle with a driver for
intercity or multi-day travel, and track their driver live. Drivers get their
own app mode, and staff get an admin dashboard.

Built with **React Native (Expo SDK 58)** and **TypeScript**, talking to a
Node.js + Supabase backend (kept in a private repository; the
security design is summarised below).

<p align="center">
  <img src="docs/screenshots/home.jpg" width="200" alt="Home" />
  <img src="docs/screenshots/book.jpg" width="200" alt="Book a ride" />
  <img src="docs/screenshots/tracking.jpg" width="200" alt="Live trip" />
  <img src="docs/screenshots/hire.jpg" width="200" alt="Vehicle hire" />
</p>

## Watch the demo

https://github.com/user-attachments/assets/a7bb14b6-5089-441e-8011-a518574d8c90

A 90-second tour with voice-over: signing up, booking a ride, following the
driver, hiring a car, safety, payments and the driver side. It was filmed from
the web version with sample data; the Android demo draws a simpler map.

## Try it

<p align="center">
  <a href="https://github.com/Mabs1010/mabs-app/releases/latest/download/mabs-demo.apk">
    <img src="https://img.shields.io/badge/Download-Android%20demo%20(APK)-D4A017?style=for-the-badge&logo=android&logoColor=white" alt="Download the Android demo (APK)" />
  </a>
</p>

The **demo build** is a complete Android app that runs on built-in sample data,
with no server or account needed. Sign in with any phone number and any 6-digit
code, or tap **Explore without signing in**.

**To install:** open the link above on an Android phone, open the downloaded
file, allow installing from this source if asked, then tap **Install**. Android
may warn that the app isn't from the Play Store; that's expected for a demo.
All releases are on the [Releases page](https://github.com/Mabs1010/mabs-app/releases).

To build it yourself:

```powershell
eas build -p android --profile demo
```

## Features

**Riders**
- Phone sign-in with a 6-digit SMS code
- Book a saloon, SUV, pickup or minivan with the fare shown up front
- Multi-stop trips and rides scheduled up to 7 days ahead
- Live driver tracking, in-app chat and calling, trip sharing
- Vehicle hire: same-day or multi-day, priced per day by zone
  (inside or outside Greater Accra), with terms the customer agrees to
- Wallet, Mobile Money (MTN, Telecel, AirtelTigo) or cash
- Loyalty points, referral codes and promo codes
- **Safety:** SOS button that texts emergency contacts with a live location

**Drivers**
- Apply with Ghana Card / licence / vehicle photos, then go online
- Accept nearby requests, navigate the trip, see earnings

**Admins**
- Dashboard behind two-step sign-in (authenticator app)
- Approve drivers, set hire rates, handle SOS alerts, with an append-only audit log

## Tech stack

| Area | Choice |
|---|---|
| App | React Native 0.88, Expo SDK 58, React 19, TypeScript |
| Navigation | React Navigation 7 (stack + bottom tabs) |
| State | Zustand |
| Networking | Axios (REST), Socket.io (live trips and chat) |
| Maps | Google Maps on Android, Apple Maps on iOS, Leaflet/OpenStreetMap on web, plus a vector stand-in map when no key is set |
| Device | expo-location, expo-notifications, expo-secure-store |
| Builds | EAS Build (demo, preview and production profiles) |

## Architecture

```mermaid
flowchart LR
  App["MABS app<br/>(React Native / Expo)"] -- "HTTPS REST" --> API["MABS API<br/>(Node.js / Express)"]
  App <-- "Socket.io<br/>(live location, chat)" --> API
  API --> DB[("Supabase<br/>Postgres + Storage")]
  API --> SMS["Twilio<br/>(SMS codes, SOS)"]
  API --> Pay["Hubtel<br/>(Mobile Money)"]
  API --> Maps["Google Maps<br/>(places, routes)"]
  API --> Push["Expo Push"]
```

The app never talks to the database directly: every read and write goes
through the API, which checks who is asking.

## Security

- **Server decides prices and payments.** Fares, promo discounts and hire
  prices are computed on the server; the app only displays them.
- **Sign-in tokens are encrypted on the phone** (Android Keystore / iOS Keychain
  via expo-secure-store), and app data is excluded from backups.
- **HTTPS only.** Installed builds refuse to send anything over plain HTTP,
  and the build itself fails if the server address isn't HTTPS.
- **Live trips are private.** The socket connection needs the same sign-in as
  the API, and riders only receive events for their own trip.
- Demo/sample data paths exist only in development and the demo build.

## Project structure

```
src/
  screens/      one folder per area: auth, booking, ride, driver, admin, wallet, safety…
  components/   shared pieces (maps, place picker, auth layout)
  ui/           design system: theme, typography, buttons, cards, icons, motion
  navigation/   rider, driver and admin navigators
  services/     API client, sockets, notifications, secure token storage
  store/        Zustand stores (auth, ride, chat, loyalty, settings)
  hooks/        reusable hooks (payment options…)
  utils/        pricing, zones, dates, phone numbers, demo data
```

## Run it locally

```powershell
npm install
```

```powershell
npx expo start
```

Scan the QR code with **Expo Go** (SDK 58). Without a backend running, the
development build falls back to sample data. To use a local backend, set
`EXPO_PUBLIC_API_URL=http://auto:3000/api` in `.env` (`auto` means "the computer
running Expo"). See [SETUP.md](SETUP.md) for details.

## Builds

| Profile | What it is |
|---|---|
| `demo` | Stand-alone APK on sample data, no server needed |
| `preview` | Installable APK against the live API (needs `EXPO_PUBLIC_API_URL` over HTTPS and `GOOGLE_MAPS_ANDROID_KEY`) |
| `production` | Play Store app bundle |
