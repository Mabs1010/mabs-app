// Extends app.json with secrets read from the environment at build time.
// Set GOOGLE_MAPS_ANDROID_KEY (and optionally GOOGLE_MAPS_IOS_KEY) as EAS
// secrets or in your shell. Without an iOS key, iOS uses Apple Maps.
// Installable builds (EAS preview/production) must talk to the server over
// HTTPS. Stop the build early instead of shipping an app that can't sign in
// or that would send data unencrypted.
const profile = process.env.EAS_BUILD_PROFILE;
if (profile && profile !== 'development' && profile !== 'demo') {
  const url = process.env.EXPO_PUBLIC_API_URL || '';
  if (!url.startsWith('https://')) {
    throw new Error(
      `[MABS] EXPO_PUBLIC_API_URL must be an https:// address for the "${profile}" build (got "${url || 'nothing'}"). ` +
      'Set it on expo.dev → Environment variables.'
    );
  }
  if (!process.env.GOOGLE_MAPS_ANDROID_KEY) {
    console.warn('[MABS] GOOGLE_MAPS_ANDROID_KEY is not set: the map will be blank in this build.');
  }
}

module.exports = ({ config }) => ({
  ...config,
  extra: {
    ...config.extra,
    // Without a key, Android builds draw MABS's own stand-in map instead of a blank Google map.
    hasGoogleMapsKey: Boolean(process.env.GOOGLE_MAPS_ANDROID_KEY),
  },
  plugins: [
    ...(config.plugins ?? []),
    'expo-sharing',
    'expo-status-bar',
    ['expo-notifications', { color: '#D4A017' }],
    [
      'expo-build-properties',
      {
        android: {
          // Release builds shrink the code with R8, which stripped the database
          // class Android's WorkManager loads by name at start-up, so the app
          // closed the moment it opened. Keep WorkManager and Room databases.
          extraProguardRules: [
            '-keep class androidx.work.** { *; }',
            '-keep class * extends androidx.room.RoomDatabase { *; }',
            '-keep class androidx.room.** { *; }',
            '-dontwarn androidx.work.**',
          ].join('\n'),
        },
      },
    ],
    [
      'react-native-maps',
      {
        androidGoogleMapsApiKey: process.env.GOOGLE_MAPS_ANDROID_KEY,
        iosGoogleMapsApiKey: process.env.GOOGLE_MAPS_IOS_KEY,
      },
    ],
  ],
});
