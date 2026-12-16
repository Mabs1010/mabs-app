// Extends app.json with secrets read from the environment at build time.
// Set GOOGLE_MAPS_ANDROID_KEY (and optionally GOOGLE_MAPS_IOS_KEY) as EAS
// secrets or in your shell. Without an iOS key, iOS uses Apple Maps.
module.exports = ({ config }) => ({
  ...config,
  plugins: [
    ...(config.plugins ?? []),
    'expo-sharing',
    'expo-status-bar',
    ['expo-notifications', { color: '#D4A017' }],
    [
      'react-native-maps',
      {
        androidGoogleMapsApiKey: process.env.GOOGLE_MAPS_ANDROID_KEY,
        iosGoogleMapsApiKey: process.env.GOOGLE_MAPS_IOS_KEY,
      },
    ],
  ],
});
