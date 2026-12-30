import { useEffect, useState } from 'react';
import { CheckCircle2, MessageCircle, X } from 'lucide-react';
import type { FinanceSnapshot, Vehicle } from '../types';
import { submitLead } from '../services/firestoreService';
import { formatWhatsAppHref, formatZAR } from '../utils/finance';
import { isValidPhone } from '../utils/validation';

interface LeadCaptureDrawerProps {
  open: boolean;
  onClose: () => void;
  vehicle: Vehicle;
  snapshot: FinanceSnapshot;
  isSeedPreviewOnly?: boolean;
}

const CONTACT_TIME_OPTIONS = [
  'Tomorrow morning (08:30 – 10:30)',
  'Midday (11:00 – 14:00)',
  'Late afternoon (15:00 – 17:30)',
  'WhatsApp text anytime',
];

export function LeadCaptureDrawer({
  open,
  onClose,
  vehicle,
  snapshot,
  isSeedPreviewOnly = false,
}: LeadCaptureDrawerProps) {
  const [buyerName, setBuyerName] = useState('');
  const [whatsappNumber, setWhatsappNumber] = useState('');
  const [preferredContactTime, setPreferredContactTime] = useState(CONTACT_TIME_OPTIONS[0]);
  const [submitting, setSubmitting] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');
  const [submitted, setSubmitted] = useState(false);

  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [open, onClose]);

  useEffect(() => {
    if (!open) {
      setErrorMsg('');
    }
  }, [open]);

  if (!open) return null;

  const vehicleSummary = `${vehicle.year} ${vehicle.make} ${vehicle.model}`;

  const whatsappDirectMsg = [
    `Hi ${vehicle.dealershipName}! I'm interested in the ${vehicleSummary} (${formatZAR(vehicle.price)}).`,
    `My estimate: ${formatZAR(snapshot.estimatedMonthly)}/mo`,
    `(Deposit ${formatZAR(snapshot.deposit)}, Trade-in ${formatZAR(snapshot.tradeIn)}, ${snapshot.termMonths} mo at ${snapshot.interestRate.toFixed(2)}%).`,
    buyerName ? `Name: ${buyerName}` : '',
    `Preferred contact: ${preferredContactTime}.`,
  ]
    .filter(Boolean)
    .join(' ');

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg('');

    const cleanName = buyerName.trim();
    if (cleanName.length < 2) {
      setErrorMsg('Please enter your full name.');
      return;
    }
    if (!isValidPhone(whatsappNumber)) {
      setErrorMsg('Please enter a valid South African WhatsApp number (e.g. 082 555 1234).');
      return;
    }
    if (isSeedPreviewOnly) {
      setErrorMsg(
        'This demo vehicle has not been saved to the database yet. Please sign in at /admin once to seed the inventory record, or message us directly on WhatsApp below.'
      );
      return;
    }

    setSubmitting(true);
    try {
      await submitLead({
        vehicleId: vehicle.id,
        vehicleSummary,
        buyerName: cleanName,
        whatsappNumber,
        preferredContactTime,
        financeSnapshot: snapshot,
      });
      setSubmitted(true);
    } catch {
      setErrorMsg(
        'We could not save your request right now. Please try again or send your estimate directly via WhatsApp below.'
      );
    } finally {
      setSubmitting(false);
    }
  };

  const handleClose = () => {
    if (submitted) {
      setSubmitted(false);
      setBuyerName('');
      setWhatsappNumber('');
    }
    onClose();
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-[#11161D]/55 backdrop-blur-[2px] p-0 sm:p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="lead-drawer-title"
      onClick={handleClose}
    >
      <div
        className="w-full sm:max-w-lg bg-white rounded-t-3xl sm:rounded-2xl border border-[#E4E7EA] shadow-2xl max-h-[92vh] flex flex-col overflow-hidden"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="w-10 h-1.5 bg-[#D5DBE1] rounded-full mx-auto mt-3 sm:hidden" />

        <div className="flex items-start justify-between gap-4 px-6 pt-5 pb-4 border-b border-[#E4E7EA]">
          <div>
            <h2 id="lead-drawer-title" className="text-lg font-semibold text-[#11161D]">
              {submitted ? 'Estimate saved' : 'Lock in this estimate'}
            </h2>
            <p className="text-xs text-[#55606E] mt-0.5">{vehicleSummary}</p>
          </div>
          <button
            type="button"
            onClick={handleClose}
            aria-label="Close drawer"
            className="min-h-[40px] min-w-[40px] flex items-center justify-center rounded-xl text-[#55606E] hover:bg-[#F3F4F2] hover:text-[#11161D] transition-colors cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="p-6 overflow-y-auto space-y-5">
          {/* Finance calculation recap */}
          <div className="rounded-xl bg-[#FAFAF8] border border-[#E4E7EA] p-4 flex items-center justify-between gap-3">
            <div>
              <p className="text-[11px] text-[#55606E] font-medium">Saved finance snapshot</p>
              <p className="text-xs text-[#323C48] font-mono tabular-nums mt-1">
                Dep {formatZAR(snapshot.deposit)} · Trade {formatZAR(snapshot.tradeIn)} ·{' '}
                {snapshot.termMonths} mo · {snapshot.interestRate.toFixed(2)}%
              </p>
            </div>
            <div className="text-right shrink-0">
              <p className="font-mono tabular-nums text-lg font-semibold text-[#0F6B4D]">
                {formatZAR(snapshot.estimatedMonthly)}
              </p>
              <p className="text-[11px] text-[#55606E]">est. / month</p>
            </div>
          </div>

          {submitted ? (
            <div className="text-center py-3 space-y-4">
              <div className="mx-auto w-12 h-12 rounded-full bg-[#EAF5F0] text-[#0F6B4D] flex items-center justify-center">
                <CheckCircle2 className="w-6 h-6" />
              </div>
              <div className="space-y-1.5">
                <h3 className="text-base font-semibold text-[#11161D]">
                  Thank you, {buyerName.trim()}
                </h3>
                <p className="text-sm text-[#55606E] leading-relaxed">
                  We have saved your exact calculation for {vehicle.dealershipName} and will reach
                  out on WhatsApp during your chosen window: <strong className="text-[#11161D]">{preferredContactTime}</strong>.
                </p>
              </div>
              <div className="pt-2 space-y-2.5">
                <a
                  href={formatWhatsAppHref(vehicle.dealershipWhatsApp, whatsappDirectMsg)}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="w-full min-h-[48px] px-5 rounded-xl bg-[#0F6B4D] hover:bg-[#0B543C] text-white text-sm font-semibold flex items-center justify-center gap-2 transition-colors"
                >
                  <MessageCircle className="w-4 h-4" />
                  Send copy on WhatsApp now
                </a>
                <button
                  type="button"
                  onClick={handleClose}
                  className="w-full min-h-[44px] rounded-xl text-sm font-medium text-[#55606E] hover:bg-[#F3F4F2] transition-colors cursor-pointer"
                >
                  Return to vehicle
                </button>
              </div>
            </div>
          ) : (
            <form onSubmit={(e) => void handleSubmit(e)} className="space-y-4">
              <div className="space-y-1.5">
                <label htmlFor="buyer-name" className="block text-sm font-medium text-[#11161D]">
                  Full name
                </label>
                <input
                  id="buyer-name"
                  type="text"
                  required
                  maxLength={100}
                  value={buyerName}
                  onChange={(e) => setBuyerName(e.target.value)}
                  placeholder="e.g. Thabo Mokoena"
                  className="w-full h-11 px-4 rounded-xl border border-[#DCE1E6] bg-white text-sm text-[#11161D] placeholder:text-[#8993A0] focus:outline-none focus:ring-2 focus:ring-[#0F6B4D]/25 focus:border-[#0F6B4D]"
                />
              </div>

              <div className="space-y-1.5">
                <label htmlFor="buyer-whatsapp" className="block text-sm font-medium text-[#11161D]">
                  WhatsApp number
                </label>
                <input
                  id="buyer-whatsapp"
                  type="tel"
                  required
                  maxLength={24}
                  value={whatsappNumber}
                  onChange={(e) => setWhatsappNumber(e.target.value)}
                  placeholder="e.g. 082 555 1234"
                  className="w-full h-11 px-4 rounded-xl border border-[#DCE1E6] bg-white text-sm font-mono tabular-nums text-[#11161D] placeholder:text-[#8993A0] placeholder:font-sans focus:outline-none focus:ring-2 focus:ring-[#0F6B4D]/25 focus:border-[#0F6B4D]"
                />
              </div>

              <div className="space-y-1.5">
                <label htmlFor="contact-time" className="block text-sm font-medium text-[#11161D]">
                  Preferred contact time
                </label>
                <select
                  id="contact-time"
                  value={preferredContactTime}
                  onChange={(e) => setPreferredContactTime(e.target.value)}
                  className="w-full h-11 px-3.5 rounded-xl border border-[#DCE1E6] bg-white text-sm text-[#11161D] focus:outline-none focus:ring-2 focus:ring-[#0F6B4D]/25 focus:border-[#0F6B4D]"
                >
                  {CONTACT_TIME_OPTIONS.map((opt) => (
                    <option key={opt} value={opt}>
                      {opt}
                    </option>
                  ))}
                </select>
              </div>

              {errorMsg && (
                <div className="rounded-xl bg-[#FDF4E7] border border-[#F2DEC0] px-4 py-3 text-xs text-[#7C470D] leading-relaxed">
                  {errorMsg}
                </div>
              )}

              <button
                type="submit"
                disabled={submitting}
                className="w-full min-h-[50px] px-5 rounded-xl bg-[#0F6B4D] hover:bg-[#0B543C] disabled:bg-[#95B5AA] text-white text-sm font-semibold flex items-center justify-center gap-2 transition-colors cursor-pointer"
              >
                {submitting ? 'Saving your enquiry...' : 'Request WhatsApp Follow-Up'}
              </button>

              <a
                href={formatWhatsAppHref(vehicle.dealershipWhatsApp, whatsappDirectMsg)}
                target="_blank"
                rel="noopener noreferrer"
                className="w-full min-h-[42px] text-xs font-medium text-[#55606E] hover:text-[#0F6B4D] flex items-center justify-center gap-1.5 transition-colors"
              >
                <MessageCircle className="w-3.5 h-3.5" />
                Or open WhatsApp directly
              </a>
            </form>
          )}
        </div>
      </div>
    </div>
  );
}
