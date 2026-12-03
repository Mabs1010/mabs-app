import { useCallback } from 'react';
import { useSettingsStore } from '../store/settingsStore';

/**
 * Lightweight translations: English, Twi (Asante) and Ghanaian Pidgin.
 *
 * Only the most-used screens are covered for now (tabs, home, trip status,
 * safety). Any key missing in Twi/Pidgin falls back to English, so screens
 * can adopt `t()` gradually.
 *
 * ⚠ The Twi and Pidgin strings are first drafts and MUST be reviewed by
 * native speakers before release. Keep them short: they share space
 * designed for English.
 */

const en = {
  // tabs
  'tab.home': 'Home',
  'tab.trips': 'Trips',
  'tab.wallet': 'Wallet',
  'tab.account': 'Account',
  'tab.drive': 'Drive',
  'tab.earnings': 'Earnings',
  // home
  'greet.morning': 'Good morning',
  'greet.afternoon': 'Good afternoon',
  'greet.evening': 'Good evening',
  'home.whereTo': 'Where to?',
  'home.headed': 'Where are you\nheaded today?',
  'home.now': 'Now',
  'home.ride': 'Ride',
  'home.rideSub': 'City trips in minutes',
  'home.hire': 'Hire',
  'home.hireSub': 'Intercity & multi-day',
  'home.schedule': 'Schedule',
  'home.multiStop': 'Multi-stop',
  'home.cars': 'Cars',
  'home.safety': 'Safety',
  'home.driversNearby': '{n} drivers nearby',
  'home.closest': 'Closest is about 3 min away',
  'home.looking': 'Looking for drivers',
  'home.lookingSub': 'We will show drivers as they come online',
  // trip status
  'trip.finding': 'Finding your driver',
  'trip.arrivingIn': 'Arriving in {n} min',
  'trip.onTheWay': 'Driver on the way',
  'trip.here': 'Your driver is here',
  'trip.toDestination': '{n} min to destination',
  'trip.enjoy': 'Enjoy your ride',
  'trip.meetAt': 'Meet at {place}',
  'trip.lookFor': 'Look for {car}',
  'trip.headingTo': 'Heading to {place}',
  // safety
  'sos.title': 'Safety',
  'sos.subtitle': 'Help is one tap away',
  'sos.tapLive': 'Tap to alert your emergency contacts and the MABS safety team',
  'sos.tapCall': 'Tap to call Ghana Police (191)',
  'sos.sending': 'Sending your alert…',
  'sos.sent': 'SOS sent',
  'sos.call191': 'Call 191',
  'sos.safe': "I'm safe",
  'sos.share': 'Share my trip',
  'sos.shareSub': 'Send your driver and route details',
  'sos.contacts': 'Emergency contacts',
  'sos.contactsHelp': 'Up to {n} people. They get a text with your location when you press SOS.',
  'sos.saveContacts': 'Save contacts',
  'sos.rideSafe': 'Ride safe',
  'sos.police': 'Police',
  'sos.ambulance': 'Ambulance',
  'sos.fire': 'Fire',
  // settings
  'settings.language': 'Language',
  'settings.langNote': 'Twi and Pidgin are new. Tell us if something reads wrong.',
};

export type TKey = keyof typeof en;
type Dict = Partial<Record<TKey, string>>;

// Draft — needs native-speaker review.
const tw: Dict = {
  'tab.home': 'Fie',
  'tab.trips': 'Akwantuo',
  'tab.wallet': 'Sika',
  'tab.account': 'Me ho',
  'tab.drive': 'Ka kaa',
  'tab.earnings': 'Mfasoɔ',
  'greet.morning': 'Maakye',
  'greet.afternoon': 'Maaha',
  'greet.evening': 'Maadwo',
  'home.whereTo': 'Ɛhe na worekɔ?',
  'home.headed': 'Ɛhe na\nworekɔ ɛnnɛ?',
  'home.now': 'Seesei',
  'home.ride': 'Kaa',
  'home.rideSub': 'Kuro mu akwantuo ntɛm',
  'home.hire': 'Fa kaa',
  'home.hireSub': 'Nkuro ntam & nna bebree',
  'home.schedule': 'Hyɛ da',
  'home.multiStop': 'Gyinaberɛ bebree',
  'home.cars': 'Kaa ahodoɔ',
  'home.safety': 'Ahobammɔ',
  'home.driversNearby': 'Drɔbafoɔ {n} bɛn wo',
  'home.closest': 'Deɛ ɔbɛn paa no bɛduru simma 3 mu',
  'home.looking': 'Yɛrehwehwɛ drɔbafoɔ',
  'home.lookingSub': 'Yɛbɛkyerɛ wo drɔbafoɔ bere a wɔba',
  'trip.finding': 'Yɛrehwehwɛ wo drɔba',
  'trip.arrivingIn': 'Ɔbɛduru simma {n} mu',
  'trip.onTheWay': 'Drɔba no reba',
  'trip.here': 'Wo drɔba no aduru',
  'trip.toDestination': 'Aka simma {n}',
  'trip.enjoy': 'Nante yie',
  'trip.meetAt': 'Hyia no wɔ {place}',
  'trip.lookFor': 'Hwehwɛ {car}',
  'trip.headingTo': 'Yɛrekɔ {place}',
  'sos.title': 'Ahobammɔ',
  'sos.subtitle': 'Mmoa wɔ hɔ ma wo',
  'sos.tapLive': 'Mia ha na yɛbɛbɔ wo nnipa ne MABS amanneɛ',
  'sos.tapCall': 'Mia ha frɛ Polisifoɔ (191)',
  'sos.sending': 'Yɛde amanneɛ no rekɔ…',
  'sos.sent': 'Yɛde SOS no akɔ',
  'sos.call191': 'Frɛ 191',
  'sos.safe': 'Me ho yɛ',
  'sos.share': 'Kyɛ me akwantuo',
  'sos.shareSub': 'Fa wo drɔba ne ɛkwan no ho nsɛm kɔma obi',
  'sos.contacts': 'Nnipa a yɛbɛfrɛ wɔn',
  'sos.contactsHelp': 'Nnipa {n}. Sɛ wo mia SOS a, wɔbɛnya nkra a wo beaeɛ ka ho.',
  'sos.saveContacts': 'Kora wɔn',
  'sos.rideSafe': 'Twi kaa yie',
  'sos.police': 'Polisi',
  'sos.ambulance': 'Ambulans',
  'sos.fire': 'Ogya',
  'settings.language': 'Kasa',
  'settings.langNote': 'Twi ne Pidgin yɛ foforɔ. Sɛ biribi nteɛ a, ka kyerɛ yɛn.',
};

// Draft — needs native-speaker review.
const pidgin: Dict = {
  'tab.home': 'House',
  'tab.trips': 'Trips',
  'tab.wallet': 'Wallet',
  'tab.account': 'My side',
  'tab.drive': 'Drive',
  'tab.earnings': 'My money',
  'greet.morning': 'Morning o',
  'greet.afternoon': 'Afternoon o',
  'greet.evening': 'Evening o',
  'home.whereTo': 'Where you dey go?',
  'home.headed': 'Where you dey\ngo today?',
  'home.now': 'Now now',
  'home.ride': 'Ride',
  'home.rideSub': 'Town trips quick quick',
  'home.hire': 'Hire',
  'home.hireSub': 'Far trips & plenty days',
  'home.schedule': 'Book am later',
  'home.multiStop': 'Plenty stops',
  'home.cars': 'Motors',
  'home.safety': 'Safety',
  'home.driversNearby': '{n} drivers dey near',
  'home.closest': 'The closest one go reach for 3 min',
  'home.looking': 'We dey find drivers',
  'home.lookingSub': 'Drivers go show as dem come online',
  'trip.finding': 'We dey find your driver',
  'trip.arrivingIn': 'E go reach for {n} min',
  'trip.onTheWay': 'Driver dey come',
  'trip.here': 'Your driver don reach',
  'trip.toDestination': '{n} min remain',
  'trip.enjoy': 'Enjoy your ride',
  'trip.meetAt': 'Meet am for {place}',
  'trip.lookFor': 'Look for {car}',
  'trip.headingTo': 'We dey go {place}',
  'sos.title': 'Safety',
  'sos.subtitle': 'Help dey near',
  'sos.tapLive': 'Press am make we alert your people and MABS',
  'sos.tapCall': 'Press am to call Police (191)',
  'sos.sending': 'We dey send am…',
  'sos.sent': 'SOS don go',
  'sos.call191': 'Call 191',
  'sos.safe': 'I dey okay',
  'sos.share': 'Share my trip',
  'sos.shareSub': 'Send your driver and road details',
  'sos.contacts': 'Your emergency people',
  'sos.contactsHelp': 'Reach {n} people. Dem go get text with where you dey when you press SOS.',
  'sos.saveContacts': 'Save dem',
  'sos.rideSafe': 'Ride safe',
  'sos.police': 'Police',
  'sos.ambulance': 'Ambulance',
  'sos.fire': 'Fire',
  'settings.language': 'Language',
  'settings.langNote': 'Twi and Pidgin be new. Tell us if something no sound correct.',
};

const DICTS: Record<string, Dict> = { en, tw, pidgin };

export function translate(lang: string, key: TKey, vars?: Record<string, string | number>) {
  let s = DICTS[lang]?.[key] ?? en[key] ?? key;
  if (vars) for (const [k, v] of Object.entries(vars)) s = s.split(`{${k}}`).join(String(v));
  return s;
}

/** `const t = useT(); t('home.whereTo')` — re-renders when the language changes. */
export function useT() {
  const lang = useSettingsStore((s) => s.language);
  return useCallback((key: TKey, vars?: Record<string, string | number>) => translate(lang, key, vars), [lang]);
}
