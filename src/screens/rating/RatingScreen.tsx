import React, { useState } from 'react';
import {
  View, Text, StyleSheet, TouchableOpacity,
  TextInput, Alert,
} from 'react-native';
import { COLORS } from '../../utils/constants';
import { useRideStore } from '../../store/rideStore';
import { useLoyaltyStore } from '../../store/loyaltyStore';

const QUICK_FEEDBACK = [
  'Great driver', 'Very punctual', 'Clean vehicle',
  'Safe driving', 'Friendly', 'Good music',
];

export default function RatingScreen({ navigation }: any) {
  const { driver, resetRide, estimatedPrice } = useRideStore();
  const { addPoints } = useLoyaltyStore();
  const [rating, setRating] = useState(0);
  const [hovered, setHovered] = useState(0);
  const [selected, setSelected] = useState<string[]>([]);
  const [comment, setComment] = useState('');

  const toggleFeedback = (item: string) => {
    setSelected((prev) =>
      prev.includes(item) ? prev.filter((i) => i !== item) : [...prev, item]
    );
  };

  const handleSubmit = () => {
    if (rating === 0) { Alert.alert('Please rate your driver'); return; }
    // Award loyalty points: 1pt per GH₵1 + 5pts for rating
    const ridePoints = Math.floor(estimatedPrice || 20);
    const ratingBonus = 5;
    addPoints(ridePoints + ratingBonus);
    Alert.alert(
      'Thank you! 🎉',
      `Your rating has been submitted.\n+${ridePoints + ratingBonus} loyalty points earned!`,
      [{ text: 'OK', onPress: () => { resetRide(); navigation.reset({ index: 0, routes: [{ name: 'MainTabs' }] }); } }],
    );
  };

  return (
    <View style={styles.container}>
      <View style={styles.driverCard}>
        <View style={styles.avatar}><Text style={styles.avatarText}>👤</Text></View>
        <Text style={styles.driverName}>{driver?.name ?? 'Your Driver'}</Text>
        <Text style={styles.driverVehicle}>
          {driver?.vehicleColor} {driver?.vehicleMake} · {driver?.plateNumber}
        </Text>
      </View>

      <Text style={styles.question}>How was your ride?</Text>

      {/* Star rating */}
      <View style={styles.starsRow}>
        {[1, 2, 3, 4, 5].map((s) => (
          <TouchableOpacity
            key={s}
            onPress={() => setRating(s)}
            onPressIn={() => setHovered(s)}
            onPressOut={() => setHovered(0)}>
            <Text style={[styles.star, (hovered || rating) >= s && styles.starActive]}>★</Text>
          </TouchableOpacity>
        ))}
      </View>
      <Text style={styles.ratingLabel}>
        {rating === 0 ? 'Tap to rate' : ['', 'Poor', 'Fair', 'Good', 'Great', 'Excellent!'][rating]}
      </Text>

      {/* Quick feedback chips */}
      {rating >= 4 && (
        <View style={styles.feedbackSection}>
          <Text style={styles.feedbackTitle}>What went well?</Text>
          <View style={styles.chipsRow}>
            {QUICK_FEEDBACK.map((item) => (
              <TouchableOpacity
                key={item}
                style={[styles.chip, selected.includes(item) && styles.chipActive]}
                onPress={() => toggleFeedback(item)}>
                <Text style={[styles.chipText, selected.includes(item) && styles.chipTextActive]}>
                  {item}
                </Text>
              </TouchableOpacity>
            ))}
          </View>
        </View>
      )}

      {/* Comment */}
      <TextInput
        style={styles.commentInput}
        placeholder="Add a comment (optional)..."
        value={comment}
        onChangeText={setComment}
        multiline
        numberOfLines={3}
      />

      <TouchableOpacity style={styles.submitBtn} onPress={handleSubmit}>
        <Text style={styles.submitBtnText}>Submit Rating</Text>
      </TouchableOpacity>

      <TouchableOpacity onPress={() => { resetRide(); navigation.reset({ index: 0, routes: [{ name: 'MainTabs' }] }); }}>
        <Text style={styles.skipText}>Skip</Text>
      </TouchableOpacity>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: COLORS.white, padding: 24, paddingTop: 60, alignItems: 'center' },
  driverCard: { alignItems: 'center', marginBottom: 32 },
  avatar: {
    width: 80, height: 80, borderRadius: 40,
    backgroundColor: COLORS.lightGray, justifyContent: 'center', alignItems: 'center', marginBottom: 12,
  },
  avatarText: { fontSize: 36 },
  driverName: { fontSize: 20, fontWeight: '800', color: COLORS.text, marginBottom: 4 },
  driverVehicle: { fontSize: 13, color: COLORS.textLight },
  question: { fontSize: 18, fontWeight: '700', color: COLORS.text, marginBottom: 20 },
  starsRow: { flexDirection: 'row', gap: 8, marginBottom: 8 },
  star: { fontSize: 48, color: COLORS.lightGray },
  starActive: { color: '#FFB800' },
  ratingLabel: { fontSize: 16, color: COLORS.textLight, marginBottom: 24, fontWeight: '600' },
  feedbackSection: { width: '100%', marginBottom: 20 },
  feedbackTitle: { fontSize: 14, fontWeight: '700', color: COLORS.text, marginBottom: 12 },
  chipsRow: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  chip: {
    borderWidth: 1.5, borderColor: COLORS.lightGray, borderRadius: 20,
    paddingHorizontal: 14, paddingVertical: 8,
  },
  chipActive: { borderColor: COLORS.primary, backgroundColor: '#FFF3CC' },
  chipText: { fontSize: 13, color: COLORS.textLight, fontWeight: '600' },
  chipTextActive: { color: COLORS.primary },
  commentInput: {
    width: '100%', borderWidth: 1.5, borderColor: COLORS.lightGray, borderRadius: 12,
    paddingHorizontal: 14, paddingVertical: 12, fontSize: 14, color: COLORS.text,
    minHeight: 80, textAlignVertical: 'top', marginBottom: 24,
  },
  submitBtn: {
    backgroundColor: COLORS.primary, borderRadius: 14, paddingVertical: 16,
    paddingHorizontal: 60, marginBottom: 16,
  },
  submitBtnText: { color: COLORS.white, fontSize: 16, fontWeight: '800' },
  skipText: { color: COLORS.textLight, fontSize: 14 },
});
