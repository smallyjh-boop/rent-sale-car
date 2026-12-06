import { CANCELLATION_POLICY } from './constants';

export interface PriceInput {
  dailyRate: number;
  weeklyRate?: number | null;
  monthlyRate?: number | null;
  days: number;
}

export function calcRentalPrice({ dailyRate, weeklyRate, monthlyRate, days }: PriceInput): number {
  if (days <= 0) return 0;
  let total = 0;
  let remaining = days;

  const months = monthlyRate ? Math.floor(remaining / 30) : 0;
  if (months > 0) {
    total += months * monthlyRate!;
    remaining -= months * 30;
  }

  const weeks = weeklyRate && remaining >= 7 ? Math.floor(remaining / 7) : 0;
  if (weeks > 0) {
    total += weeks * weeklyRate!;
    remaining -= weeks * 7;
  }

  total += remaining * dailyRate;
  return Math.round(total * 100) / 100;
}

export function calcCommission(subtotal: number, rate: number): { commission: number; payout: number } {
  const commission = Math.round(subtotal * rate * 100) / 100;
  return { commission, payout: Math.round((subtotal - commission) * 100) / 100 };
}

export function calcRefundRate(pickupAt: Date, cancelledAt: Date): number {
  const hoursBefore = (pickupAt.getTime() - cancelledAt.getTime()) / 36e5;
  if (hoursBefore >= CANCELLATION_POLICY.freeBeforeHours) return 1;
  if (hoursBefore > 0) return CANCELLATION_POLICY.partialRefundRate;
  return CANCELLATION_POLICY.noShowRefundRate;
}

export function calcDays(pickup: Date, returnDate: Date): number {
  const ms = returnDate.getTime() - pickup.getTime();
  return Math.max(0, Math.ceil(ms / 864e5));
}
