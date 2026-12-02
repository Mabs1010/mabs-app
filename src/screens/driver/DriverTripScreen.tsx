import React, { useState } from 'react';
import { Linking, StyleSheet, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { SafeMapView } from '../../components/MapViewWrapper';
import AnimatedAvatar from '../../components/AnimatedAvatar';
import { Alert, Button, colors, IconButton, radius, Row, shadow, space, Txt, useResponsive } from '../../ui';

type Phase = 'going_to_pickup' | 'arrived' | 'in_trip' | 'completed';

const PHASE: Record<Phase, { step: number; title: string; sub: string; cta: string }> = {
  going_to_pickup: { step: 0, title: 'Head to pickup', sub: 'Your rider has been notified', cta: "I've arrived" },
  arrived: { step: 1, title: 'Waiting for rider', sub: 'Confirm the rider before you start', cta: 'Start trip' },
  in_trip: { step: 2, title: 'Trip in progress', sub: 'Drive safely', cta: 'Complete trip' },
  completed: { step: 3, title: 'Trip complete', sub: '', cta: '' },
};

export default function DriverTripScreen({ route, navigation }: any) {
  const insets = useSafeAreaInsets();
  const { height } = useResponsive();
  const { request } = route.params ?? {};
  const [phase, setPhase] = useState<Phase>('going_to_pickup');
  const p = PHASE[phase];

  const next = () => {
    if (phase === 'going_to_pickup') setPhase('arrived');
    else if (phase === 'arrived') setPhase('in_trip');
    else if (phase === 'in_trip') {
      setPhase('completed');
      Alert.alert('Trip complete', `You earned GH₵${request?.price ?? 0}.`, [
        { text: 'Done', onPress: () => navigation.navigate('DriverHome') },
      ]);
    }
  };

  const cancel = () => Alert.alert('Cancel this trip?', 'The rider will be notified.', [
    { text: 'Keep trip', style: 'cancel' },
    { text: 'Cancel trip', style: 'destructive', onPress: () => navigation.navigate('DriverHome') },
  ]);

  return (
    <View style={styles.container}>
      <SafeMapView style={StyleSheet.absoluteFill} showsUserLocation centerOffsetY={-Math.min(200, height * 0.24)} />
      <View style={[styles.back, { top: insets.top + space.sm }]}>
        <IconButton icon="back" onPress={() => navigation.goBack()} accessibilityLabel="Go back" />
      </View>

      <View style={styles.sheetWrap}>
        <View style={[styles.sheet, { paddingBottom: insets.bottom + space.lg }]}>
          <View style={styles.progress}>
            {[0, 1, 2].map((i) => <View key={i} style={[styles.seg, i <= p.step && { backgroundColor: colors.gold }]} />)}
          </View>
          <Txt variant="h1">{p.title}</Txt>
          {p.sub ? <Txt variant="small">{p.sub}</Txt> : null}

          <View style={styles.rider}>
            <AnimatedAvatar name={request?.riderName ?? 'Rider'} size={48} />
            <View style={{ flex: 1 }}>
              <Txt variant="bodyStrong">{request?.riderName ?? 'Rider'}</Txt>
              <Txt variant="caption" numberOfLines={1}>{phase === 'in_trip' ? request?.destination : request?.pickup}</Txt>
            </View>
            <Txt variant="h2">GH₵{request?.price ?? 0}</Txt>
          </View>

          <Row gap={space.xs}>
            {/* requests carry no phone yet */}
            <Button title="Call" icon="call" variant="secondary" size="md" disabled={!request?.phone}
              onPress={() => Linking.openURL(`tel:${request.phone}`)} style={{ flex: 1 }} />
            <Button title="Message" icon="chat" variant="secondary" size="md" onPress={() => navigation.navigate('Chat')} style={{ flex: 1 }} />
          </Row>

          {phase !== 'completed' ? <Button title={p.cta} onPress={next} /> : null}
          {phase !== 'completed' && phase !== 'in_trip' ? (
            <Button title="Cancel trip" variant="ghost" size="md" onPress={cancel} />
          ) : null}
        </View>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: colors.canvas },
  back: { position: 'absolute', left: space.md },
  sheetWrap: { position: 'absolute', left: 0, right: 0, bottom: 0, alignItems: 'center' },
  sheet: {
    width: '100%', maxWidth: 560, backgroundColor: colors.surface, borderTopLeftRadius: radius.xl, borderTopRightRadius: radius.xl,
    padding: space.lg, gap: space.md, ...shadow.lg,
  },
  progress: { flexDirection: 'row', gap: 6 },
  seg: { flex: 1, height: 4, borderRadius: 2, backgroundColor: colors.border },
  rider: { flexDirection: 'row', alignItems: 'center', gap: space.sm, padding: space.md, borderRadius: radius.lg, backgroundColor: colors.surfaceAlt },
});
