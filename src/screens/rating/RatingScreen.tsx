import React, { useEffect, useRef, useState } from 'react';
import { Animated, Pressable, StyleSheet, View } from 'react-native';
import { useRideStore } from '../../store/rideStore';
import { useLoyaltyStore } from '../../store/loyaltyStore';
import AnimatedAvatar from '../../components/AnimatedAvatar';
import { rateRide } from '../../services/api';
import { Alert, Button, Card, Chip, colors, Icon, Screen, space, TextField, Txt } from '../../ui';

const QUICK_FEEDBACK = ['Great driver', 'On time', 'Clean car', 'Safe driving', 'Friendly', 'Good music'];
const NEEDS_WORK = ['Late pickup', 'Unsafe driving', 'Dirty car', 'Rude', 'Wrong route'];
const RATING_LABELS = ['Tap a star to rate', 'Poor', 'Fair', 'Good', 'Great', 'Excellent'];

function StarButton({ active, onPress, index }: { active: boolean; onPress: () => void; index: number }) {
  const scale = useRef(new Animated.Value(1)).current;
  useEffect(() => {
    Animated.spring(scale, { toValue: active ? 1.12 : 1, useNativeDriver: true, tension: 140, friction: 6 }).start();
  }, [active]);
  return (
    <Pressable onPress={onPress} accessibilityRole="button" accessibilityLabel={`${index} star${index > 1 ? 's' : ''}`} hitSlop={4}>
      <Animated.View style={{ transform: [{ scale }] }}>
        <Icon name="star" size={44} color={active ? colors.star : colors.borderStrong} fill={active ? colors.star : colors.surfaceAlt} strokeWidth={1.6} />
      </Animated.View>
    </Pressable>
  );
}

export default function RatingScreen({ navigation }: any) {
  const { driver, resetRide, estimatedPrice, rideId } = useRideStore();
  const { addPoints, loadPoints } = useLoyaltyStore();
  const [rating, setRating] = useState(0);
  const [selected, setSelected] = useState<string[]>([]);
  const [comment, setComment] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const driverName = driver?.name ?? 'your driver';

  const finish = () => { resetRide(); navigation.reset({ index: 0, routes: [{ name: 'MainTabs' }] }); };

  const toggle = (item: string) =>
    setSelected((prev) => (prev.includes(item) ? prev.filter((i) => i !== item) : [...prev, item]));

  const handleSubmit = async () => {
    if (rating === 0 || submitting) return;
    if (rideId) {
      setSubmitting(true);
      try {
        const fullComment = [selected.join(', '), comment.trim()].filter(Boolean).join(' — ');
        await rateRide(rideId, rating, fullComment || undefined);
      } catch (err: any) {
        setSubmitting(false);
        Alert.alert('Could not submit rating', err?.response?.data?.error ?? 'Please try again.');
        return;
      }
    }
    // Live accounts: the server awarded ride points at completion and 5 for this rating.
    const points = rideId ? Math.floor(estimatedPrice || 0) + 5 : Math.floor(estimatedPrice || 20) + 5;
    if (rideId) loadPoints(); else addPoints(points);
    Alert.alert('Thanks for your feedback', `You earned ${points} loyalty points on this trip.`, [{ text: 'Done', onPress: finish }]);
  };

  const chips = rating >= 4 ? QUICK_FEEDBACK : NEEDS_WORK;

  return (
    <Screen
      width="narrow"
      footer={
        <View style={{ gap: 2 }}>
          <Button title="Submit rating" onPress={handleSubmit} loading={submitting} disabled={rating === 0} />
          <Button title="Skip for now" variant="ghost" size="md" onPress={finish} />
        </View>
      }>
      <View style={styles.hero}>
        <AnimatedAvatar name={driver?.name ?? 'Driver'} size={84} />
        <Txt variant="h1" align="center" style={{ marginTop: space.md }}>How was your trip?</Txt>
        <Txt variant="body" color={colors.inkSoft} align="center">
          Rate {driverName}
          {driver?.plateNumber ? ` · ${driver.vehicleMake ?? ''} ${driver.plateNumber}` : ''}
        </Txt>
      </View>

      <Card style={{ alignItems: 'center', paddingVertical: space.xl }}>
        <View style={styles.stars}>
          {[1, 2, 3, 4, 5].map((s) => (
            <StarButton key={s} index={s} active={rating >= s} onPress={() => { setRating(s); setSelected([]); }} />
          ))}
        </View>
        <Txt variant="h3" color={rating ? colors.ink : colors.muted} style={{ marginTop: space.md }}>{RATING_LABELS[rating]}</Txt>
        {estimatedPrice ? <Txt variant="caption" style={{ marginTop: 4 }}>Trip fare GH₵{estimatedPrice}</Txt> : null}
      </Card>

      {rating > 0 ? (
        <>
          <Txt variant="h3" style={{ marginTop: space.xl, marginBottom: space.sm }}>
            {rating >= 4 ? 'What went well?' : 'What could be better?'}
          </Txt>
          <View style={styles.chips}>
            {chips.map((c) => <Chip key={c} label={c} icon={selected.includes(c) ? 'check' : undefined} selected={selected.includes(c)} onPress={() => toggle(c)} />)}
          </View>
          <TextField placeholder="Anything else? (optional)" multiline value={comment} onChangeText={setComment} style={{ marginTop: space.lg }} />
        </>
      ) : null}
    </Screen>
  );
}

const styles = StyleSheet.create({
  hero: { alignItems: 'center', paddingTop: space.xl, paddingBottom: space.xl, gap: 2 },
  stars: { flexDirection: 'row', gap: space.xs },
  chips: { flexDirection: 'row', flexWrap: 'wrap', gap: space.xs },
});
