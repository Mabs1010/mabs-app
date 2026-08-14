import React, { useState, useEffect, useRef } from 'react';
import { View, Text, StyleSheet, TouchableOpacity, ScrollView, TextInput, Alert, Animated, Dimensions } from 'react-native';

const C = {
  primary: '#D4A017', secondary: '#3E1C00', white: '#FFFFFF',
  bg: '#FDF8F0', gray: '#EDE0CC', text: '#1A0A00', light: '#7D5A3C',
  error: '#F44336', goldLight: '#FFF3CC',
};

const VEHICLES = [
  { id: 'saloon', name: 'Saloon Car', icon: '🚗', fare: 15, day: 350, seats: 4 },
  { id: 'suv', name: 'SUV / 4x4', icon: '🚙', fare: 25, day: 550, seats: 7 },
  { id: 'pickup', name: 'Pickup Truck', icon: '🛻', fare: 20, day: 480, seats: 3 },
  { id: 'minivan', name: 'Minivan / CVU', icon: '🚐', fare: 30, day: 650, seats: 10 },
  { id: 'bus', name: 'Mini Bus', icon: '🚌', fare: 50, day: 900, seats: 18 },
];

const CITIES = ['Accra','Kumasi','Tamale','Takoradi','Cape Coast','Tema','Ho','Sunyani','Bolgatanga','Wa'];

const NOTIFICATIONS = [
  { id: 'n1', icon: '🚗', title: 'Driver Found!', body: 'Kofi Asante is on his way.', time: '2 min ago', read: false },
  { id: 'n2', icon: '🎁', title: 'Special Offer!', body: 'Use MABS10 for GH₵10 off your next ride!', time: '1 hr ago', read: false },
  { id: 'n3', icon: '💳', title: 'Payment Received', body: 'GH₵50 top-up via MTN MoMo was successful.', time: '3 hrs ago', read: true },
  { id: 'n4', icon: '✅', title: 'Ride Complete', body: 'Your ride to Accra Mall is complete. Rate your driver!', time: 'Yesterday', read: true },
  { id: 'n5', icon: '🎉', title: 'Referral Bonus!', body: 'Your friend Ama joined MABS. GH₵10 added to wallet!', time: '3 days ago', read: true },
];

export default function App() {
  const [screen, setScreen] = useState('welcome');
  const [tripMode, setTripMode] = useState('short');
  const [vehicle, setVehicle] = useState(VEHICLES[0]);
  const [toCity, setToCity] = useState('');
  const [days, setDays] = useState(1);
  const [points, setPoints] = useState(320);
  const [notifs, setNotifs] = useState(NOTIFICATIONS);
  const go = (s) => setScreen(s);
  const unread = notifs.filter(n => !n.read).length;

  // ── WELCOME ──────────────────────────────────────────────
  if (screen === 'welcome') return (
    <View style={{ flex: 1, backgroundColor: C.secondary, justifyContent: 'center', alignItems: 'center', padding: 32 }}>
      <Text style={{ fontSize: 72, fontWeight: '900', color: C.primary, letterSpacing: 6, marginBottom: 8 }}>MABS</Text>
      <Text style={{ color: 'rgba(255,255,255,0.75)', fontSize: 16, marginBottom: 12, textAlign: 'center' }}>Ghana's Fastest Ride Service 🇬🇭</Text>
      <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8, justifyContent: 'center', marginBottom: 48 }}>
        {['🚗 Saloon','🚙 SUV','🛻 Pickup','🚐 Minivan'].map(b => (
          <View key={b} style={{ backgroundColor: 'rgba(255,255,255,0.1)', borderRadius: 20, paddingHorizontal: 14, paddingVertical: 6, borderWidth: 1, borderColor: 'rgba(255,255,255,0.2)' }}>
            <Text style={{ color: C.white, fontSize: 13 }}>{b}</Text>
          </View>
        ))}
      </View>
      <TouchableOpacity style={[st.btn, { backgroundColor: C.primary, marginBottom: 12 }]} onPress={() => go('home')}>
        <Text style={{ color: C.white, fontWeight: '800', fontSize: 16 }}>🚀 Get Started as Rider</Text>
      </TouchableOpacity>
      <TouchableOpacity style={[st.btn, { borderWidth: 1.5, borderColor: 'rgba(255,255,255,0.4)', marginBottom: 20 }]} onPress={() => go('home')}>
        <Text style={{ color: 'rgba(255,255,255,0.8)', fontSize: 14 }}>I already have an account</Text>
      </TouchableOpacity>
      <View style={{ flexDirection: 'row', alignItems: 'center', gap: 12, marginBottom: 20, width: '100%' }}>
        <View style={{ flex: 1, height: 1, backgroundColor: 'rgba(255,255,255,0.2)' }} />
        <Text style={{ color: 'rgba(255,255,255,0.5)' }}>or</Text>
        <View style={{ flex: 1, height: 1, backgroundColor: 'rgba(255,255,255,0.2)' }} />
      </View>
      <TouchableOpacity style={[st.btn, { borderWidth: 1.5, borderColor: C.primary }]} onPress={() => go('driver_register')}>
        <Text style={{ color: C.primary, fontSize: 15, fontWeight: '700' }}>🚗 Register as a Driver</Text>
      </TouchableOpacity>
    </View>
  );

  // ── ONBOARDING ────────────────────────────────────────────
  if (screen === 'onboarding') {
    const slides = [
      { icon: '🚗', title: "Ghana's Fastest Ride Service", sub: 'Book a saloon, SUV, pickup or minivan anywhere in Ghana in seconds.' },
      { icon: '🗺️', title: 'Intercity & Long Distance', sub: 'Need a car for days? Hire from Accra to Kumasi, Tamale and beyond.' },
      { icon: '💳', title: 'Pay with MoMo', sub: 'MTN MoMo, Vodafone Cash, AirtelTigo Money or cash. Your choice.' },
      { icon: '🛡️', title: 'Safe & Verified', sub: 'All drivers verified with Ghana Card or Voter\'s ID. Ride safely.' },
    ];
    const [slide, setSlide] = useState(0);
    return (
      <View style={{ flex: 1, backgroundColor: C.secondary }}>
        <View style={{ flex: 1, justifyContent: 'center', alignItems: 'center', padding: 40 }}>
          <Text style={{ fontSize: 80, marginBottom: 32 }}>{slides[slide].icon}</Text>
          <Text style={{ fontSize: 26, fontWeight: '900', color: C.white, textAlign: 'center', marginBottom: 16 }}>{slides[slide].title}</Text>
          <Text style={{ fontSize: 16, color: 'rgba(255,255,255,0.7)', textAlign: 'center', lineHeight: 26 }}>{slides[slide].sub}</Text>
        </View>
        <View style={{ flexDirection: 'row', justifyContent: 'center', gap: 8, paddingBottom: 24 }}>
          {slides.map((_, i) => (
            <View key={i} style={{ width: i === slide ? 24 : 8, height: 8, borderRadius: 4, backgroundColor: i === slide ? C.primary : 'rgba(255,255,255,0.3)' }} />
          ))}
        </View>
        <View style={{ flexDirection: 'row', justifyContent: 'space-between', paddingHorizontal: 32, paddingBottom: 48 }}>
          <TouchableOpacity onPress={() => go('welcome')}><Text style={{ color: 'rgba(255,255,255,0.6)', fontSize: 15 }}>Skip</Text></TouchableOpacity>
          <TouchableOpacity style={[st.btn, { backgroundColor: C.primary }]} onPress={() => slide < 3 ? setSlide(slide + 1) : go('welcome')}>
            <Text style={{ color: C.white, fontWeight: '800' }}>{slide < 3 ? 'Next →' : 'Get Started'}</Text>
          </TouchableOpacity>
        </View>
      </View>
    );
  }

  // ── HOME ──────────────────────────────────────────────────
  if (screen === 'home') return (
    <View style={{ flex: 1 }}>
      <ScrollView style={{ flex: 1, backgroundColor: C.bg }}>
        <View style={{ height: 220, backgroundColor: '#D4B896', justifyContent: 'center', alignItems: 'center' }}>
          <Text style={{ fontSize: 52 }}>🗺️</Text>
          <Text style={{ color: C.secondary, fontWeight: '700', fontSize: 16, marginTop: 8 }}>Live Map — Accra, Ghana</Text>
          <Text style={{ color: C.light, fontSize: 12, marginTop: 4 }}>Full map in production build</Text>
        </View>
        <View style={{ backgroundColor: C.white, borderTopLeftRadius: 24, borderTopRightRadius: 24, padding: 20, marginTop: -20 }}>
          <View style={{ width: 40, height: 4, backgroundColor: C.gray, borderRadius: 2, alignSelf: 'center', marginBottom: 16 }} />

          {/* Top bar */}
          <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 16 }}>
            <Text style={{ fontSize: 18, fontWeight: '800', color: C.text }}>Hi, Kwame 👋</Text>
            <View style={{ flexDirection: 'row', gap: 8 }}>
              <TouchableOpacity onPress={() => go('notifications')} style={{ backgroundColor: C.bg, width: 40, height: 40, borderRadius: 20, justifyContent: 'center', alignItems: 'center' }}>
                <Text style={{ fontSize: 18 }}>🔔</Text>
                {unread > 0 && <View style={{ position: 'absolute', top: 2, right: 2, width: 16, height: 16, borderRadius: 8, backgroundColor: C.error, justifyContent: 'center', alignItems: 'center' }}>
                  <Text style={{ color: C.white, fontSize: 10, fontWeight: '800' }}>{unread}</Text>
                </View>}
              </TouchableOpacity>
              <TouchableOpacity onPress={() => go('loyalty')} style={{ backgroundColor: C.goldLight, width: 40, height: 40, borderRadius: 20, justifyContent: 'center', alignItems: 'center' }}>
                <Text style={{ fontSize: 18 }}>⭐</Text>
              </TouchableOpacity>
            </View>
          </View>

          {/* Loyalty strip */}
          <TouchableOpacity onPress={() => go('loyalty')} style={{ backgroundColor: C.goldLight, borderRadius: 12, padding: 12, marginBottom: 14, flexDirection: 'row', alignItems: 'center', borderWidth: 1, borderColor: C.primary }}>
            <Text style={{ fontSize: 22, marginRight: 10 }}>⭐</Text>
            <View style={{ flex: 1 }}>
              <Text style={{ fontWeight: '800', color: C.secondary, fontSize: 13 }}>{points} Loyalty Points</Text>
              <Text style={{ color: C.light, fontSize: 11, marginTop: 2 }}>Earn more on your next ride</Text>
            </View>
            <Text style={{ color: C.primary, fontSize: 18, fontWeight: '700' }}>›</Text>
          </TouchableOpacity>

          {/* Available cars banner */}
          <TouchableOpacity onPress={() => go('cars')} style={{ flexDirection: 'row', alignItems: 'center', backgroundColor: C.goldLight, borderRadius: 14, padding: 14, marginBottom: 14, borderWidth: 1.5, borderColor: C.primary }}>
            <Text style={{ fontSize: 26 }}>🚗</Text>
            <View style={{ flex: 1, marginLeft: 10 }}>
              <Text style={{ fontWeight: '800', color: C.primary, fontSize: 14 }}>See Available Cars</Text>
              <Text style={{ color: C.light, fontSize: 11, marginTop: 2 }}>8 vehicles ready near you</Text>
            </View>
            <Text style={{ fontSize: 22, color: C.primary }}>›</Text>
          </TouchableOpacity>

          {/* CTAs */}
          <View style={{ flexDirection: 'row', gap: 12, marginBottom: 16 }}>
            <TouchableOpacity onPress={() => go('book')} style={{ flex: 1, backgroundColor: C.bg, borderRadius: 14, padding: 14, alignItems: 'center', borderWidth: 1.5, borderColor: C.gray }}>
              <Text style={{ fontSize: 28 }}>⚡</Text>
              <Text style={{ fontWeight: '800', color: C.text, fontSize: 13, marginTop: 4 }}>Quick Ride</Text>
              <Text style={{ color: C.light, fontSize: 11, marginTop: 2 }}>City trips</Text>
            </TouchableOpacity>
            <TouchableOpacity onPress={() => go('hire')} style={{ flex: 1, backgroundColor: C.primary, borderRadius: 14, padding: 14, alignItems: 'center' }}>
              <Text style={{ fontSize: 28 }}>🗺️</Text>
              <Text style={{ fontWeight: '800', color: C.white, fontSize: 13, marginTop: 4 }}>Hire a Vehicle</Text>
              <Text style={{ color: 'rgba(255,255,255,0.8)', fontSize: 11, marginTop: 2 }}>Intercity & long trips</Text>
            </TouchableOpacity>
          </View>

          {/* Quick actions */}
          <View style={{ flexDirection: 'row', justifyContent: 'space-between', marginBottom: 16 }}>
            {[['📅','Schedule'],['📍','Multi-Stop'],['💳','Wallet'],['🚨','Safety']].map(([icon, label]) => (
              <TouchableOpacity key={label} style={{ alignItems: 'center', flex: 1 }} onPress={() => label === 'Wallet' ? go('wallet') : label === 'Safety' ? go('sos') : null}>
                <Text style={{ fontSize: 26 }}>{icon}</Text>
                <Text style={{ fontSize: 11, color: C.light, fontWeight: '600', marginTop: 4 }}>{label}</Text>
              </TouchableOpacity>
            ))}
          </View>

          {/* Vehicle strip */}
          <View style={{ flexDirection: 'row', gap: 8 }}>
            {VEHICLES.slice(0, 3).map(v => (
              <TouchableOpacity key={v.id} onPress={() => setVehicle(v)} style={{ flex: 1, borderRadius: 12, borderWidth: 1.5, borderColor: vehicle.id === v.id ? C.primary : C.gray, padding: 10, alignItems: 'center', backgroundColor: vehicle.id === v.id ? C.goldLight : C.white }}>
                <Text style={{ fontSize: 22 }}>{v.icon}</Text>
                <Text style={{ fontSize: 10, fontWeight: '700', color: vehicle.id === v.id ? C.primary : C.light, marginTop: 4 }}>{v.name}</Text>
                <Text style={{ fontSize: 10, color: C.light, marginTop: 2 }}>GH₵{v.fare}+</Text>
              </TouchableOpacity>
            ))}
          </View>
        </View>
      </ScrollView>

      {/* Tab bar */}
      <View style={{ flexDirection: 'row', backgroundColor: C.white, borderTopWidth: 1, borderTopColor: C.gray, paddingBottom: 8, paddingTop: 6 }}>
        {[['🏠','Home','home'],['🕐','Trips','trips'],['💳','Wallet','wallet'],['👤','Profile','profile']].map(([icon, label, tab]) => (
          <TouchableOpacity key={tab} style={{ flex: 1, alignItems: 'center' }}
            onPress={() => tab === 'wallet' ? go('wallet') : tab === 'profile' ? go('profile') : go('home')}>
            <Text style={{ fontSize: 22 }}>{icon}</Text>
            <Text style={{ fontSize: 10, color: tab === 'home' ? C.primary : C.light, fontWeight: '600', marginTop: 2 }}>{label}</Text>
          </TouchableOpacity>
        ))}
      </View>
    </View>
  );

  // ── NOTIFICATIONS ─────────────────────────────────────────
  if (screen === 'notifications') return (
    <ScrollView style={{ flex: 1, backgroundColor: C.bg }}>
      <View style={st.header}>
        <TouchableOpacity onPress={() => go('home')}><Text style={st.back}>←</Text></TouchableOpacity>
        <Text style={st.htitle}>Notifications {unread > 0 ? `(${unread})` : ''}</Text>
        <TouchableOpacity onPress={() => setNotifs(n => n.map(x => ({ ...x, read: true })))}>
          <Text style={{ color: C.primary, fontWeight: '600', fontSize: 13 }}>Mark all read</Text>
        </TouchableOpacity>
      </View>
      {notifs.map(n => (
        <TouchableOpacity key={n.id} onPress={() => setNotifs(prev => prev.map(x => x.id === n.id ? { ...x, read: true } : x))}
          style={{ flexDirection: 'row', backgroundColor: C.white, borderRadius: 14, padding: 14, marginHorizontal: 16, marginBottom: 10, borderLeftWidth: n.read ? 0 : 3, borderLeftColor: C.primary }}>
          <View style={{ width: 44, height: 44, borderRadius: 22, backgroundColor: C.goldLight, justifyContent: 'center', alignItems: 'center', marginRight: 12 }}>
            <Text style={{ fontSize: 20 }}>{n.icon}</Text>
          </View>
          <View style={{ flex: 1 }}>
            <View style={{ flexDirection: 'row', alignItems: 'center', marginBottom: 4 }}>
              <Text style={{ fontSize: 14, fontWeight: '700', color: C.text, flex: 1 }}>{n.title}</Text>
              {!n.read && <View style={{ width: 8, height: 8, borderRadius: 4, backgroundColor: C.primary }} />}
            </View>
            <Text style={{ fontSize: 13, color: C.light, lineHeight: 18, marginBottom: 4 }}>{n.body}</Text>
            <Text style={{ fontSize: 11, color: '#9E9E9E' }}>{n.time}</Text>
          </View>
        </TouchableOpacity>
      ))}
    </ScrollView>
  );

  // ── LOYALTY ───────────────────────────────────────────────
  if (screen === 'loyalty') return (
    <ScrollView style={{ flex: 1, backgroundColor: C.bg }}>
      <View style={st.header}>
        <TouchableOpacity onPress={() => go('home')}><Text style={st.back}>←</Text></TouchableOpacity>
        <Text style={st.htitle}>Loyalty Points</Text>
        <View style={{ width: 80 }} />
      </View>
      <View style={{ backgroundColor: C.secondary, margin: 16, borderRadius: 20, padding: 24, alignItems: 'center' }}>
        <View style={{ backgroundColor: 'rgba(255,255,255,0.1)', borderRadius: 20, paddingHorizontal: 16, paddingVertical: 6, marginBottom: 16 }}>
          <Text style={{ color: C.primary, fontWeight: '800', fontSize: 14 }}>🥇 Gold Member</Text>
        </View>
        <Text style={{ fontSize: 56, fontWeight: '900', color: C.primary }}>{points}</Text>
        <Text style={{ color: 'rgba(255,255,255,0.7)', fontSize: 14, marginTop: 4 }}>MABS Points</Text>
        <Text style={{ color: C.primary, fontSize: 13, fontWeight: '600', marginTop: 4 }}>≈ GH₵{(points / 100 * 5).toFixed(2)} value</Text>
        <View style={{ width: '100%', marginTop: 16 }}>
          <View style={{ height: 6, backgroundColor: 'rgba(255,255,255,0.2)', borderRadius: 3, overflow: 'hidden' }}>
            <View style={{ height: '100%', width: `${(points / 2000) * 100}%`, backgroundColor: C.primary, borderRadius: 3 }} />
          </View>
          <Text style={{ color: 'rgba(255,255,255,0.6)', fontSize: 11, marginTop: 6, textAlign: 'center' }}>{2000 - points} points to Platinum</Text>
        </View>
      </View>

      <View style={[st.card, { margin: 16 }]}>
        <Text style={st.cardTitle}>How to Earn Points</Text>
        {[['🚗','Complete a ride','1pt per GH₵1'],['🗺️','Hire a vehicle','1.5pts per GH₵1'],['🎁','Refer a friend','50pts'],['⭐','Rate your driver','5pts'],['📅','Schedule a ride','10 bonus pts']].map(([icon, label, pts]) => (
          <View key={label} style={{ flexDirection: 'row', alignItems: 'center', paddingVertical: 10, borderBottomWidth: 1, borderBottomColor: C.gray }}>
            <Text style={{ fontSize: 20, marginRight: 12 }}>{icon}</Text>
            <Text style={{ flex: 1, fontSize: 14, color: C.text }}>{label}</Text>
            <Text style={{ fontSize: 13, fontWeight: '700', color: C.primary }}>{pts}</Text>
          </View>
        ))}
      </View>

      <Text style={{ fontSize: 16, fontWeight: '700', color: C.text, paddingHorizontal: 16, marginBottom: 10 }}>Redeem Rewards</Text>
      {[['🚗','GH₵5 Ride Discount',100],['🎫','GH₵10 Ride Discount',200],['⚡','Free Short Ride',500],['💰','GH₵50 Wallet Credit',1000]].map(([icon, title, pts]) => (
        <View key={title} style={[st.card, { flexDirection: 'row', alignItems: 'center', marginHorizontal: 16, marginBottom: 10 }]}>
          <Text style={{ fontSize: 28, marginRight: 12 }}>{icon}</Text>
          <View style={{ flex: 1 }}>
            <Text style={{ fontSize: 14, fontWeight: '700', color: C.text }}>{title}</Text>
            <Text style={{ fontSize: 12, color: C.light, marginTop: 2 }}>{pts} points</Text>
          </View>
          <TouchableOpacity
            style={{ backgroundColor: points >= pts ? C.primary : C.gray, borderRadius: 10, paddingHorizontal: 14, paddingVertical: 8 }}
            onPress={() => points >= pts ? (setPoints(p => p - pts), Alert.alert('🎉 Redeemed!', `${title} applied!`)) : Alert.alert('Not enough points')}>
            <Text style={{ color: C.white, fontSize: 12, fontWeight: '700' }}>{points >= pts ? 'Redeem' : `Need ${pts - points}`}</Text>
          </TouchableOpacity>
        </View>
      ))}
    </ScrollView>
  );

  // ── DRIVER REGISTER ───────────────────────────────────────
  if (screen === 'driver_register') return (
    <ScrollView style={{ flex: 1, backgroundColor: C.bg }}>
      <View style={st.header}>
        <TouchableOpacity onPress={() => go('welcome')}><Text style={st.back}>←</Text></TouchableOpacity>
        <Text style={st.htitle}>Become a Driver</Text>
        <View style={{ width: 32 }} />
      </View>
      <View style={[st.card, { margin: 16 }]}>
        <Text style={st.cardTitle}>Why drive with MABS?</Text>
        {[['💰','Earn GH₵350-900/day depending on vehicle'],['⏰','Set your own hours — drive when you want'],['🛡️','Safety support & 24/7 assistance'],['📱','Easy app to manage trips & earnings']].map(([icon, text]) => (
          <View key={text} style={{ flexDirection: 'row', paddingVertical: 10, gap: 12 }}>
            <Text style={{ fontSize: 20 }}>{icon}</Text>
            <Text style={{ flex: 1, fontSize: 14, color: C.text, lineHeight: 20 }}>{text}</Text>
          </View>
        ))}
      </View>
      <View style={[st.card, { margin: 16, marginTop: 0 }]}>
        <Text style={st.cardTitle}>Personal Info</Text>
        {[['Full Name','e.g. Kofi Asante'],['Phone Number','XX XXX XXXX'],['ID Number','GHA-XXXXXXXXX-X'],["Driver's License",'License number']].map(([label, ph]) => (
          <View key={label}>
            <Text style={{ fontSize: 12, fontWeight: '600', color: C.text, marginBottom: 6, marginTop: 12 }}>{label} *</Text>
            <TextInput style={{ borderWidth: 1.5, borderColor: C.gray, borderRadius: 10, paddingHorizontal: 12, height: 48, fontSize: 14, color: C.text }} placeholder={ph} />
          </View>
        ))}
      </View>
      <View style={[st.card, { margin: 16, marginTop: 0 }]}>
        <Text style={st.cardTitle}>Vehicle Type</Text>
        <ScrollView horizontal showsHorizontalScrollIndicator={false} style={{ marginTop: 8 }}>
          {VEHICLES.map(v => (
            <TouchableOpacity key={v.id} onPress={() => setVehicle(v)} style={{ borderRadius: 10, borderWidth: 1.5, borderColor: vehicle.id === v.id ? C.primary : C.gray, padding: 10, alignItems: 'center', marginRight: 8, minWidth: 80, backgroundColor: vehicle.id === v.id ? C.goldLight : C.white }}>
              <Text style={{ fontSize: 24 }}>{v.icon}</Text>
              <Text style={{ fontSize: 10, color: vehicle.id === v.id ? C.primary : C.light, fontWeight: '600', marginTop: 4, textAlign: 'center' }}>{v.name}</Text>
              <Text style={{ fontSize: 10, color: C.light, marginTop: 2 }}>GH₵{v.day}/day</Text>
            </TouchableOpacity>
          ))}
        </ScrollView>
      </View>
      <TouchableOpacity style={[st.btn, { backgroundColor: C.primary, margin: 16 }]}
        onPress={() => Alert.alert('🎉 Application Submitted!', "Your driver application is under review. We'll notify you within 24 hours.", [{ text: 'OK', onPress: () => go('welcome') }])}>
        <Text style={{ color: C.white, fontSize: 16, fontWeight: '800' }}>Submit Application</Text>
      </TouchableOpacity>
    </ScrollView>
  );

  // ── HIRE ──────────────────────────────────────────────────
  if (screen === 'hire') return (
    <ScrollView style={{ flex: 1, backgroundColor: C.bg }}>
      <View style={st.header}>
        <TouchableOpacity onPress={() => go('home')}><Text style={st.back}>←</Text></TouchableOpacity>
        <Text style={st.htitle}>Book a Vehicle</Text>
        <View style={{ width: 32 }} />
      </View>
      <View style={{ flexDirection: 'row', gap: 12, padding: 16 }}>
        {[['short','⚡ Short Trip','City or same-day'],['long','🗺️ Long Hire','Multi-day across Ghana']].map(([id, label, sub]) => (
          <TouchableOpacity key={id} onPress={() => setTripMode(id)} style={{ flex: 1, borderRadius: 14, borderWidth: 2, borderColor: tripMode === id ? C.primary : C.gray, padding: 14, alignItems: 'center', backgroundColor: tripMode === id ? C.goldLight : C.white }}>
            <Text style={{ fontWeight: '800', color: tripMode === id ? C.primary : C.light, fontSize: 14 }}>{label}</Text>
            <Text style={{ color: C.light, fontSize: 11, marginTop: 4, textAlign: 'center' }}>{sub}</Text>
          </TouchableOpacity>
        ))}
      </View>
      <View style={[st.card, { margin: 16, marginTop: 0 }]}>
        <Text style={st.cardTitle}>📍 Select Destination</Text>
        <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8, marginTop: 8 }}>
          {CITIES.map(c => (
            <TouchableOpacity key={c} onPress={() => setToCity(c)} style={{ paddingHorizontal: 14, paddingVertical: 8, borderRadius: 20, borderWidth: 1.5, borderColor: toCity === c ? C.primary : C.gray, backgroundColor: toCity === c ? C.goldLight : C.white }}>
              <Text style={{ color: toCity === c ? C.primary : C.light, fontWeight: '600', fontSize: 13 }}>{c}</Text>
            </TouchableOpacity>
          ))}
        </View>
      </View>
      {tripMode === 'long' && (
        <View style={[st.card, { margin: 16, marginTop: 0 }]}>
          <Text style={st.cardTitle}>🗓️ Number of Days</Text>
          <View style={{ flexDirection: 'row', alignItems: 'center', gap: 20, marginTop: 12 }}>
            <TouchableOpacity onPress={() => setDays(Math.max(1, days - 1))} style={{ width: 40, height: 40, borderRadius: 20, backgroundColor: C.goldLight, justifyContent: 'center', alignItems: 'center', borderWidth: 1.5, borderColor: C.primary }}>
              <Text style={{ fontSize: 22, color: C.primary, fontWeight: '700' }}>−</Text>
            </TouchableOpacity>
            <Text style={{ fontSize: 20, fontWeight: '800', color: C.text, minWidth: 100, textAlign: 'center' }}>{days} {days === 1 ? 'day' : 'days'}</Text>
            <TouchableOpacity onPress={() => setDays(days + 1)} style={{ width: 40, height: 40, borderRadius: 20, backgroundColor: C.goldLight, justifyContent: 'center', alignItems: 'center', borderWidth: 1.5, borderColor: C.primary }}>
              <Text style={{ fontSize: 22, color: C.primary, fontWeight: '700' }}>+</Text>
            </TouchableOpacity>
          </View>
        </View>
      )}
      <View style={[st.card, { margin: 16, marginTop: 0 }]}>
        <Text style={st.cardTitle}>🚗 Choose Vehicle</Text>
        {VEHICLES.map(v => (
          <TouchableOpacity key={v.id} onPress={() => setVehicle(v)} style={{ flexDirection: 'row', alignItems: 'center', paddingVertical: 14, borderBottomWidth: 1, borderBottomColor: C.gray, backgroundColor: vehicle.id === v.id ? C.goldLight : 'transparent', borderRadius: 10, paddingHorizontal: 8, marginHorizontal: -8 }}>
            <Text style={{ fontSize: 32 }}>{v.icon}</Text>
            <View style={{ flex: 1, marginLeft: 12 }}>
              <Text style={{ fontSize: 15, fontWeight: '700', color: vehicle.id === v.id ? C.primary : C.text }}>{v.name}</Text>
              <Text style={{ fontSize: 12, color: C.light, marginTop: 2 }}>👥 {v.seats} seats</Text>
            </View>
            <View style={{ alignItems: 'flex-end' }}>
              <Text style={{ fontSize: 16, fontWeight: '800', color: vehicle.id === v.id ? C.primary : C.text }}>GH₵{tripMode === 'long' ? v.day : v.fare}</Text>
              <Text style={{ fontSize: 11, color: C.light }}>{tripMode === 'long' ? '/day' : 'base'}</Text>
            </View>
          </TouchableOpacity>
        ))}
      </View>
      {toCity && (
        <View style={{ backgroundColor: C.goldLight, borderRadius: 16, padding: 16, margin: 16, marginTop: 0 }}>
          <Text style={{ fontSize: 15, fontWeight: '800', color: C.primary, marginBottom: 12 }}>Estimated Cost</Text>
          <View style={{ flexDirection: 'row', justifyContent: 'space-between', marginBottom: 8 }}><Text style={{ color: C.light }}>Route</Text><Text style={{ fontWeight: '600', color: C.text }}>Accra → {toCity}</Text></View>
          <View style={{ flexDirection: 'row', justifyContent: 'space-between', marginBottom: 8 }}><Text style={{ color: C.light }}>Vehicle</Text><Text style={{ fontWeight: '600', color: C.text }}>{vehicle.name}</Text></View>
          {tripMode === 'long' && <View style={{ flexDirection: 'row', justifyContent: 'space-between', marginBottom: 8 }}><Text style={{ color: C.light }}>Days</Text><Text style={{ fontWeight: '600', color: C.text }}>{days}</Text></View>}
          <View style={{ flexDirection: 'row', justifyContent: 'space-between', borderTopWidth: 1, borderTopColor: C.primary, paddingTop: 10, marginTop: 4 }}>
            <Text style={{ fontSize: 15, fontWeight: '700', color: C.primary }}>Total</Text>
            <Text style={{ fontSize: 24, fontWeight: '900', color: C.primary }}>GH₵{tripMode === 'long' ? vehicle.day * days : vehicle.fare}</Text>
          </View>
        </View>
      )}
      <TouchableOpacity style={[st.btn, { backgroundColor: C.primary, margin: 16 }]} onPress={() => toCity ? (setPoints(p => p + Math.floor((tripMode === 'long' ? vehicle.day * days : vehicle.fare) * 1.5)), Alert.alert('✅ Booking Confirmed!', `${vehicle.name}\nAccra → ${toCity}\nGH₵${tripMode === 'long' ? vehicle.day * days : vehicle.fare}\n\n+${Math.floor((tripMode === 'long' ? vehicle.day * days : vehicle.fare) * 1.5)} loyalty points earned!`)) : Alert.alert('Please select a destination')}>
        <Text style={{ color: C.white, fontSize: 16, fontWeight: '800' }}>Confirm Booking</Text>
      </TouchableOpacity>
    </ScrollView>
  );

  // ── BOOK ──────────────────────────────────────────────────
  if (screen === 'book') return (
    <ScrollView style={{ flex: 1, backgroundColor: C.bg }}>
      <View style={st.header}>
        <TouchableOpacity onPress={() => go('home')}><Text style={st.back}>←</Text></TouchableOpacity>
        <Text style={st.htitle}>Quick Ride</Text>
        <View style={{ width: 32 }} />
      </View>
      <View style={[st.card, { margin: 16 }]}>
        <Text style={st.cardTitle}>📍 Where to?</Text>
        {['Accra Mall, Spintex','Kotoka Airport','University of Ghana, Legon','Osu Oxford Street','Tema Community 1'].map(dest => (
          <TouchableOpacity key={dest} onPress={() => { setPoints(p => p + 25); Alert.alert('🚗 Ride Requested!', `Heading to ${dest}\nEstimated: GH₵${Math.floor(Math.random()*30)+15}\nDriver arriving in 4 min\n\n+25 loyalty points earned!`); }} style={{ flexDirection: 'row', alignItems: 'center', paddingVertical: 14, borderBottomWidth: 1, borderBottomColor: C.gray }}>
            <Text style={{ fontSize: 18 }}>📍</Text>
            <Text style={{ flex: 1, fontSize: 14, fontWeight: '600', color: C.text, marginLeft: 10 }}>{dest}</Text>
            <Text style={{ color: C.primary, fontSize: 18 }}>›</Text>
          </TouchableOpacity>
        ))}
      </View>
    </ScrollView>
  );

  // ── WALLET ────────────────────────────────────────────────
  if (screen === 'wallet') return (
    <ScrollView style={{ flex: 1, backgroundColor: C.bg }}>
      <View style={st.header}>
        <TouchableOpacity onPress={() => go('home')}><Text style={st.back}>←</Text></TouchableOpacity>
        <Text style={st.htitle}>Wallet</Text>
        <View style={{ width: 32 }} />
      </View>
      <View style={{ backgroundColor: C.secondary, margin: 16, borderRadius: 20, padding: 24, alignItems: 'center' }}>
        <Text style={{ color: 'rgba(255,255,255,0.8)', fontSize: 14 }}>MABS Wallet Balance</Text>
        <Text style={{ color: C.white, fontSize: 44, fontWeight: '900', marginVertical: 12 }}>GH₵ 45.50</Text>
        <TouchableOpacity style={[st.btn, { backgroundColor: C.primary }]} onPress={() => Alert.alert('Top Up', 'Select MoMo:\n• MTN MoMo\n• Vodafone Cash\n• AirtelTigo Money')}>
          <Text style={{ color: C.white, fontWeight: '800', fontSize: 15 }}>+ Top Up</Text>
        </TouchableOpacity>
      </View>
      <View style={[st.card, { margin: 16 }]}>
        <Text style={st.cardTitle}>Payment Methods</Text>
        {[['📱','MTN MoMo','Active'],['🔴','Vodafone Cash',''],['🔵','AirtelTigo Money',''],['💵','Cash to Driver','']].map(([icon, label, badge]) => (
          <View key={label} style={{ flexDirection: 'row', alignItems: 'center', paddingVertical: 12, borderBottomWidth: 1, borderBottomColor: C.gray }}>
            <Text style={{ fontSize: 22 }}>{icon}</Text>
            <Text style={{ flex: 1, fontSize: 15, color: C.text, marginLeft: 12 }}>{label}</Text>
            {badge ? <View style={{ backgroundColor: '#E8F5E9', borderRadius: 8, paddingHorizontal: 8, paddingVertical: 3 }}><Text style={{ fontSize: 11, color: '#388E3C', fontWeight: '700' }}>{badge}</Text></View> : null}
          </View>
        ))}
      </View>
      <View style={[st.card, { margin: 16, marginTop: 0 }]}>
        <Text style={st.cardTitle}>Recent Transactions</Text>
        {[['Ride to Accra Mall',-28,'Today'],['Top-up via MTN MoMo',50,'Yesterday'],['Referral bonus',10,'Mon'],['Ride to Airport',-35,'Sun']].map(([desc, amt, date]) => (
          <View key={desc} style={{ flexDirection: 'row', alignItems: 'center', paddingVertical: 10, borderBottomWidth: 1, borderBottomColor: C.gray }}>
            <View style={{ width: 36, height: 36, borderRadius: 18, backgroundColor: amt > 0 ? '#E8F5E9' : '#FFEBEE', justifyContent: 'center', alignItems: 'center', marginRight: 12 }}>
              <Text>{amt > 0 ? '↓' : '↑'}</Text>
            </View>
            <View style={{ flex: 1 }}>
              <Text style={{ fontSize: 14, fontWeight: '600', color: C.text }}>{desc}</Text>
              <Text style={{ fontSize: 12, color: C.light, marginTop: 2 }}>{date}</Text>
            </View>
            <Text style={{ fontSize: 15, fontWeight: '800', color: amt > 0 ? '#388E3C' : C.error }}>{amt > 0 ? '+' : ''}GH₵{Math.abs(amt)}</Text>
          </View>
        ))}
      </View>
    </ScrollView>
  );

  // ── CARS ──────────────────────────────────────────────────
  if (screen === 'cars') return (
    <ScrollView style={{ flex: 1, backgroundColor: C.bg }}>
      <View style={st.header}>
        <TouchableOpacity onPress={() => go('home')}><Text style={st.back}>←</Text></TouchableOpacity>
        <Text style={st.htitle}>Available Cars</Text>
        <Text style={{ color: C.primary, fontWeight: '700' }}>8 available</Text>
      </View>
      {[
        { name: 'Silver Toyota Corolla 2021', driver: 'Kofi Asante', rating: 4.9, eta: '3 min', type: 'Saloon Car', icon: '🚗', plate: 'GR-2341-21' },
        { name: 'White Land Cruiser 2020', driver: 'Yaw Boateng', rating: 4.8, eta: '6 min', type: 'SUV / 4x4', icon: '🚙', plate: 'AS-1122-20' },
        { name: 'Black Ford Ranger 2022', driver: 'Kwesi Mensah', rating: 4.7, eta: '8 min', type: 'Pickup Truck', icon: '🛻', plate: 'GW-5543-22' },
        { name: 'White Toyota HiAce 2019', driver: 'Abena Sarpong', rating: 4.9, eta: '10 min', type: 'Minivan / CVU', icon: '🚐', plate: 'GR-8821-19' },
      ].map(car => (
        <View key={car.plate} style={[st.card, { margin: 16, marginBottom: 0 }]}>
          <View style={{ flexDirection: 'row', alignItems: 'flex-start', marginBottom: 12 }}>
            <View style={{ width: 52, height: 52, borderRadius: 14, backgroundColor: C.goldLight, justifyContent: 'center', alignItems: 'center' }}>
              <Text style={{ fontSize: 28 }}>{car.icon}</Text>
            </View>
            <View style={{ flex: 1, marginLeft: 12 }}>
              <Text style={{ fontSize: 15, fontWeight: '800', color: C.text }}>{car.name}</Text>
              <Text style={{ fontSize: 12, color: C.light, marginTop: 2 }}>🪪 {car.plate}</Text>
              <Text style={{ fontSize: 12, color: C.primary, fontWeight: '700', marginTop: 2 }}>{car.type}</Text>
            </View>
            <View style={{ backgroundColor: '#E8F5E9', borderRadius: 10, paddingHorizontal: 8, paddingVertical: 4 }}>
              <Text style={{ fontSize: 11, color: '#388E3C', fontWeight: '700' }}>● Available</Text>
            </View>
          </View>
          <View style={{ flexDirection: 'row', alignItems: 'center', marginBottom: 12 }}>
            <View style={{ width: 36, height: 36, borderRadius: 18, backgroundColor: C.goldLight, justifyContent: 'center', alignItems: 'center', marginRight: 10 }}>
              <Text style={{ fontWeight: '800', color: C.primary }}>{car.driver[0]}</Text>
            </View>
            <View style={{ flex: 1 }}>
              <Text style={{ fontSize: 13, fontWeight: '700', color: C.text }}>{car.driver}</Text>
              <Text style={{ fontSize: 11, color: C.light, marginTop: 2 }}>⭐ {car.rating} · 🕐 {car.eta}</Text>
            </View>
          </View>
          <TouchableOpacity style={[st.btn, { backgroundColor: C.primary }]} onPress={() => go('hire')}>
            <Text style={{ color: C.white, fontWeight: '800', fontSize: 15 }}>Book This Vehicle</Text>
          </TouchableOpacity>
        </View>
      ))}
      <View style={{ height: 16 }} />
    </ScrollView>
  );

  // ── SOS ───────────────────────────────────────────────────
  if (screen === 'sos') return (
    <ScrollView style={{ flex: 1, backgroundColor: C.bg }}>
      <View style={st.header}>
        <TouchableOpacity onPress={() => go('home')}><Text style={st.back}>←</Text></TouchableOpacity>
        <Text style={st.htitle}>Safety</Text>
        <View style={{ width: 32 }} />
      </View>
      <View style={{ alignItems: 'center', paddingVertical: 32 }}>
        <TouchableOpacity onPress={() => Alert.alert('🚨 SOS Alert', 'Calling Ghana Police (191) and alerting your emergency contacts.')} style={{ width: 140, height: 140, borderRadius: 70, backgroundColor: C.error, justifyContent: 'center', alignItems: 'center', shadowColor: C.error, shadowOpacity: 0.4, shadowRadius: 20, elevation: 10 }}>
          <Text style={{ color: C.white, fontSize: 32, fontWeight: '900' }}>SOS</Text>
          <Text style={{ color: 'rgba(255,255,255,0.8)', fontSize: 11, marginTop: 4 }}>Hold for emergency</Text>
        </TouchableOpacity>
        <Text style={{ color: C.light, fontSize: 13, textAlign: 'center', paddingHorizontal: 40, marginTop: 16 }}>Calls Ghana Police (191) and alerts your contacts</Text>
      </View>
      <View style={[st.card, { margin: 16 }]}>
        <Text style={st.cardTitle}>Safety Tips</Text>
        {['Always verify the driver\'s name and plate number','Share your trip with a trusted contact','Sit in the back seat when riding alone','Trust your instincts — cancel if something feels wrong'].map(tip => (
          <View key={tip} style={{ flexDirection: 'row', gap: 10, marginBottom: 10 }}>
            <Text style={{ fontSize: 16 }}>✅</Text>
            <Text style={{ flex: 1, fontSize: 13, color: C.light, lineHeight: 20 }}>{tip}</Text>
          </View>
        ))}
      </View>
    </ScrollView>
  );

  // ── PROFILE ───────────────────────────────────────────────
  if (screen === 'profile') return (
    <ScrollView style={{ flex: 1, backgroundColor: C.bg }}>
      <View style={st.header}>
        <TouchableOpacity onPress={() => go('home')}><Text style={st.back}>←</Text></TouchableOpacity>
        <Text style={st.htitle}>Profile</Text>
        <View style={{ width: 32 }} />
      </View>
      <View style={{ alignItems: 'center', padding: 24 }}>
        <View style={{ width: 88, height: 88, borderRadius: 44, backgroundColor: C.primary, justifyContent: 'center', alignItems: 'center', marginBottom: 12 }}>
          <Text style={{ fontSize: 36, fontWeight: '800', color: C.white }}>K</Text>
        </View>
        <Text style={{ fontSize: 22, fontWeight: '800', color: C.text }}>Kwame Mensah</Text>
        <Text style={{ color: C.light, marginTop: 4 }}>+233 20 123 4567</Text>
        <View style={{ backgroundColor: C.goldLight, borderRadius: 12, paddingHorizontal: 12, paddingVertical: 6, marginTop: 8, flexDirection: 'row', gap: 8 }}>
          <Text style={{ color: C.primary, fontWeight: '700' }}>⭐ 4.9 Rating</Text>
          <Text style={{ color: C.secondary, fontWeight: '700' }}>· {points} pts</Text>
        </View>
      </View>
      {[['🔔','Notifications','notifications'],['⭐','Loyalty Points & Rewards','loyalty'],['🕐','Ride History',null],['💳','Wallet & Payments','wallet'],['🎁','Refer & Earn',null],['🚗','Driver Registration','driver_register'],['📊','Admin Dashboard','admin'],['⚙️','Settings',null]].map(([icon, label, nav]) => (
        <TouchableOpacity key={label} onPress={() => nav ? go(nav) : null} style={{ flexDirection: 'row', alignItems: 'center', backgroundColor: C.white, borderRadius: 14, padding: 16, marginHorizontal: 16, marginBottom: 10 }}>
          <Text style={{ fontSize: 20 }}>{icon}</Text>
          <Text style={{ flex: 1, fontSize: 15, color: C.text, marginLeft: 12 }}>{label}</Text>
          <Text style={{ color: C.light, fontSize: 20 }}>›</Text>
        </TouchableOpacity>
      ))}
      <TouchableOpacity style={[st.btn, { backgroundColor: C.error, margin: 16 }]} onPress={() => go('welcome')}>
        <Text style={{ color: C.white, fontSize: 15, fontWeight: '700' }}>Logout</Text>
      </TouchableOpacity>
    </ScrollView>
  );
 
  // ── ADMIN ─────────────────────────────────────────────────
  if (screen === 'admin') return (
    <ScrollView style={{ flex: 1, backgroundColor: C.bg }}>
      <View style={{ backgroundColor: C.secondary, paddingHorizontal: 20, paddingTop: 52, paddingBottom: 16 }}>
        <TouchableOpacity onPress={() => go('profile')}><Text style={{ color: C.primary, fontSize: 24, fontWeight: '700' }}>←</Text></TouchableOpacity>
        <Text style={{ fontSize: 22, fontWeight: '800', color: C.white, marginTop: 8 }}>Admin Dashboard</Text>
      </View>
      <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 10, padding: 16 }}>
        {[['🚗','Today\'s Rides','43',C.primary],['👤','Active Drivers','18/34','#4CAF50'],['💰','Today Revenue','GH₵2,840',C.secondary],['📋','Pending Bookings','7','#FF9800'],['📊','Total Rides','1,247','#9C27B0'],['📈','Month Revenue','GH₵67,500','#2196F3']].map(([icon, label, value, color]) => (
          <View key={label} style={{ width: '47%', backgroundColor: C.white, borderRadius: 14, padding: 14, borderLeftWidth: 4, borderLeftColor: color }}>
            <Text style={{ fontSize: 22, marginBottom: 8 }}>{icon}</Text>
            <Text style={{ fontSize: 20, fontWeight: '900', color, marginBottom: 4 }}>{value}</Text>
            <Text style={{ fontSize: 11, color: C.light }}>{label}</Text>
          </View>
        ))}
      </View>
      <View style={[st.card, { margin: 16 }]}>
        <Text style={st.cardTitle}>Quick Actions</Text>
        {[['📢','Send Push Notification'],['🎁','Create Promo Code'],['💸','Process Driver Payouts'],['📊','Export Reports']].map(([icon, label]) => (
          <TouchableOpacity key={label} onPress={() => Alert.alert(label, 'Feature available in full admin web panel.')} style={{ flexDirection: 'row', alignItems: 'center', paddingVertical: 14, borderBottomWidth: 1, borderBottomColor: C.gray }}>
            <Text style={{ fontSize: 20, marginRight: 12 }}>{icon}</Text>
            <Text style={{ flex: 1, fontSize: 14, color: C.text }}>{label}</Text>
            <Text style={{ color: C.light, fontSize: 18 }}>›</Text>
          </TouchableOpacity>
        ))}
      </View>
      <View style={[st.card, { margin: 16, marginTop: 0 }]}>
        <Text style={st.cardTitle}>Recent Drivers</Text>
        {[['Kofi Asante','Online','Toyota Corolla',4.9],['Yaw Boateng','Online','Land Cruiser',4.8],['Abena Sarpong','Offline','Toyota HiAce',4.9]].map(([name, status, vehicle, rating]) => (
          <View key={name} style={{ flexDirection: 'row', alignItems: 'center', paddingVertical: 12, borderBottomWidth: 1, borderBottomColor: C.gray }}>
            <View style={{ width: 40, height: 40, borderRadius: 20, backgroundColor: C.goldLight, justifyContent: 'center', alignItems: 'center', marginRight: 10 }}>
              <Text style={{ fontWeight: '800', color: C.primary }}>{name[0]}</Text>
            </View>
            <View style={{ flex: 1 }}>
              <Text style={{ fontSize: 14, fontWeight: '700', color: C.text }}>{name}</Text>
              <Text style={{ fontSize: 11, color: C.light, marginTop: 2 }}>{vehicle} · ⭐ {rating}</Text>
            </View>
            <View style={{ backgroundColor: status === 'Online' ? '#E8F5E9' : '#F5F5F5', borderRadius: 8, paddingHorizontal: 8, paddingVertical: 3 }}>
              <Text style={{ fontSize: 11, color: status === 'Online' ? '#388E3C' : '#9E9E9E', fontWeight: '700' }}>{status}</Text>
            </View>
          </View>
        ))}
      </View>
    </ScrollView>
  );

  return null;
}

const st = StyleSheet.create({
  btn: { borderRadius: 12, paddingVertical: 14, paddingHorizontal: 32, alignItems: 'center' },
  header: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', backgroundColor: '#FFFFFF', paddingHorizontal: 20, paddingTop: 52, paddingBottom: 16, borderBottomWidth: 1, borderBottomColor: '#EDE0CC' },
  back: { fontSize: 24, color: '#D4A017', fontWeight: '700' },
  htitle: { fontSize: 18, fontWeight: '800', color: '#1A0A00' },
  card: { backgroundColor: '#FFFFFF', borderRadius: 16, padding: 16, shadowColor: '#000', shadowOpacity: 0.06, shadowRadius: 8, elevation: 2 },
  cardTitle: { fontSize: 15, fontWeight: '700', color: '#1A0A00', marginBottom: 12 },
});
