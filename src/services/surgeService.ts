// Surge pricing logic for MABS
// Prices increase during peak hours and high demand

export interface SurgeInfo {
  multiplier: number;
  label: string;
  reason: string;
  color: string;
}

const PEAK_HOURS = [
  { start: 6, end: 9 },   // Morning rush
  { start: 16, end: 20 }, // Evening rush
];

const PEAK_DAYS = [5, 6]; // Friday, Saturday (0=Sunday)

export const getSurgeMultiplier = (nearbyDrivers: number = 5): SurgeInfo => {
  const now = new Date();
  const hour = now.getHours();
  const day = now.getDay();

  const isPeakHour = PEAK_HOURS.some((p) => hour >= p.start && hour < p.end);
  const isPeakDay = PEAK_DAYS.includes(day);
  const isLowSupply = nearbyDrivers < 3;

  let multiplier = 1.0;
  let reasons: string[] = [];

  if (isPeakHour) { multiplier += 0.3; reasons.push('peak hours'); }
  if (isPeakDay) { multiplier += 0.2; reasons.push('weekend'); }
  if (isLowSupply) { multiplier += 0.3; reasons.push('high demand'); }

  multiplier = Math.min(multiplier, 2.0); // Cap at 2x

  if (multiplier >= 1.8) return { multiplier, label: '🔥 Very High Demand', reason: reasons.join(', '), color: '#F44336' };
  if (multiplier >= 1.4) return { multiplier, label: '⚡ High Demand', reason: reasons.join(', '), color: '#FF9800' };
  if (multiplier >= 1.1) return { multiplier, label: '📈 Slightly Busy', reason: reasons.join(', '), color: '#FFC107' };
  return { multiplier: 1.0, label: 'Normal Pricing', reason: '', color: '#4CAF50' };
};

export const applySurge = (basePrice: number, surge: SurgeInfo): number => {
  return Math.round(basePrice * surge.multiplier);
};

export const formatSurgeLabel = (surge: SurgeInfo): string => {
  if (surge.multiplier === 1.0) return '';
  return `${surge.label} (${surge.multiplier.toFixed(1)}x)`;
};
