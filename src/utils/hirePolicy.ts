/**
 * MABS hire rules, as shown to customers. The server is the source of truth
 * (mabs-backend/src/utils/hirePolicy.js) and sends these numbers with the day
 * rates; the defaults below are only used until they arrive.
 */
export type HirePolicy = {
  termsVersion: string;
  freeCancelHours: number;
  cancelFeeDays: number;
  lateGraceMinutes: number;
  deposit: number;
  driverIncluded: boolean;
};

export const DEFAULT_HIRE_POLICY: HirePolicy = {
  termsVersion: '2026-12-05',
  freeCancelHours: 24,
  cancelFeeDays: 1,
  lateGraceMinutes: 60,
  deposit: 0,
  driverIncluded: true,
};

const graceText = (min: number) =>
  min % 60 === 0 ? `${min / 60} hour${min === 60 ? '' : 's'}` : `${min} minutes`;

/** Short lines for the booking screens. */
export function hireRules(p: HirePolicy = DEFAULT_HIRE_POLICY) {
  return {
    driver: 'A MABS driver comes with the car and does all the driving.',
    deposit: p.deposit > 0 ? `GH₵${p.deposit} refundable deposit at pickup.` : 'No deposit.',
    late: `Each day lasts 24 hours from pickup. After ${graceText(p.lateGraceMinutes)} of grace, every extra day (or part of one) is charged at the day rate.`,
    cancel: `Free to cancel until ${p.freeCancelHours} hours before pickup. After that, cancelling costs ${p.cancelFeeDays === 1 ? "one day's rate" : `${p.cancelFeeDays} days' rate`}.`,
  };
}

/** Pickup moment from an ISO date (YYYY-MM-DD) and HH:MM. Ghana is on GMT all year. */
export function pickupAt(isoDate: string, time = '08:00'): Date | null {
  const t = Date.parse(`${String(isoDate).slice(0, 10)}T${String(time).slice(0, 5)}:00Z`);
  return Number.isNaN(t) ? null : new Date(t);
}

/** Hours from now until pickup (negative once it has passed). */
export function hoursUntil(isoDate: string, time?: string, now = Date.now()): number | null {
  const at = pickupAt(isoDate, time);
  return at ? (at.getTime() - now) / 3600e3 : null;
}

/** What a customer would pay to cancel now. */
export function cancelFee(dayRate: number, isoDate: string, time?: string, p: HirePolicy = DEFAULT_HIRE_POLICY): number {
  const h = hoursUntil(isoDate, time);
  if (h === null || h >= p.freeCancelHours) return 0;
  return Math.round(dayRate * p.cancelFeeDays);
}
