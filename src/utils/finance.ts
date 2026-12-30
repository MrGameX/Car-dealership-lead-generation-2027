import type { FinanceSnapshot } from '../types';

export function formatZAR(amount: number): string {
  const safe = Number.isFinite(amount) ? Math.round(amount) : 0;
  return `R ${safe.toString().replace(/\B(?=(\d{3})+(?!\d))/g, ' ')}`;
}

export function formatKm(km: number): string {
  const safe = Number.isFinite(km) ? Math.round(km) : 0;
  return `${safe.toString().replace(/\B(?=(\d{3})+(?!\d))/g, ' ')} km`;
}

export function calculateMonthlyRepayment(
  vehiclePrice: number,
  deposit: number,
  tradeIn: number,
  termMonths: 48 | 60 | 72,
  annualInterestRate: number
): number {
  const principal = Math.max(0, vehiclePrice - deposit - tradeIn);
  if (principal <= 0) return 0;

  const monthlyRate = Math.max(0, annualInterestRate) / 100 / 12;
  if (monthlyRate === 0) {
    return Math.round(principal / termMonths);
  }

  const factor = Math.pow(1 + monthlyRate, termMonths);
  const payment = (principal * monthlyRate * factor) / (factor - 1);
  return Math.round(payment);
}

export function buildFinanceSnapshot(
  vehiclePrice: number,
  deposit: number,
  tradeIn: number,
  termMonths: 48 | 60 | 72,
  interestRate: number
): FinanceSnapshot {
  const clampedDeposit = Math.max(0, Math.min(vehiclePrice, Math.round(deposit)));
  const clampedTradeIn = Math.max(0, Math.min(vehiclePrice, Math.round(tradeIn)));
  const clampedRate = Math.max(0, Math.min(40, Number(interestRate.toFixed(2))));

  return {
    deposit: clampedDeposit,
    tradeIn: clampedTradeIn,
    termMonths,
    interestRate: clampedRate,
    estimatedMonthly: calculateMonthlyRepayment(
      vehiclePrice,
      clampedDeposit,
      clampedTradeIn,
      termMonths,
      clampedRate
    ),
  };
}

export function formatWhatsAppHref(rawPhone: string, message: string): string {
  let digits = rawPhone.replace(/[^\d+]/g, '');
  if (digits.startsWith('+')) {
    digits = digits.slice(1);
  } else if (digits.startsWith('0') && digits.length === 10) {
    digits = `27${digits.slice(1)}`;
  }
  return `https://wa.me/${digits}?text=${encodeURIComponent(message)}`;
}

export function formatLicenceDate(dateStr: string): string {
  if (!dateStr) return 'Valid';
  const parsed = new Date(dateStr);
  if (Number.isNaN(parsed.getTime())) return dateStr;
  return parsed.toLocaleDateString('en-ZA', { month: 'short', year: 'numeric' });
}

export function formatTimestamp(ts: unknown): string {
  if (!ts) return 'Just now';
  if (typeof ts === 'object' && ts !== null && 'toDate' in ts && typeof (ts as { toDate: () => Date }).toDate === 'function') {
    const d = (ts as { toDate: () => Date }).toDate();
    return d.toLocaleString('en-ZA', {
      day: '2-digit',
      month: 'short',
      hour: '2-digit',
      minute: '2-digit',
    });
  }
  if (typeof ts === 'string') {
    const d = new Date(ts);
    if (!Number.isNaN(d.getTime())) {
      return d.toLocaleString('en-ZA', {
        day: '2-digit',
        month: 'short',
        hour: '2-digit',
        minute: '2-digit',
      });
    }
  }
  return 'Recent';
}
