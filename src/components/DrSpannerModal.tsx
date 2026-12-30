import { CalendarCheck, CheckCircle2, ShieldCheck, Wrench, X } from 'lucide-react';
import { useEffect } from 'react';

interface DrSpannerModalProps {
  open: boolean;
  onClose: () => void;
  dealershipName: string;
  vehicleLabel: string;
  licenceDiscValidUntil: string;
}

export function DrSpannerModal({
  open,
  onClose,
  dealershipName,
  vehicleLabel,
  licenceDiscValidUntil,
}: DrSpannerModalProps) {
  useEffect(() => {
    if (!open) return;
    const handleKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', handleKey);
    return () => window.removeEventListener('keydown', handleKey);
  }, [open, onClose]);

  if (!open) return null;

  return (
    <div
      className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-[#11161D]/55 backdrop-blur-[2px] p-0 sm:p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="dr-spanner-title"
      onClick={onClose}
    >
      <div
        className="w-full sm:max-w-lg bg-white rounded-t-3xl sm:rounded-2xl border border-[#E4E7EA] shadow-xl overflow-hidden max-h-[90vh] flex flex-col"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="w-10 h-1.5 bg-[#D5DBE1] rounded-full mx-auto mt-3 sm:hidden" />

        <div className="flex items-start justify-between gap-4 px-6 pt-5 pb-4 border-b border-[#E4E7EA]">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-[#EAF5F0] text-[#0F6B4D] flex items-center justify-center shrink-0">
              <Wrench className="w-5 h-5" />
            </div>
            <div>
              <h2
                id="dr-spanner-title"
                className="text-lg font-semibold text-[#11161D] leading-tight"
              >
                Dr. Spanner Ready
              </h2>
              <p className="text-xs text-[#55606E] mt-0.5">
                Complimentary post-sale handover included with this vehicle
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close Dr. Spanner modal"
            className="min-h-[40px] min-w-[40px] flex items-center justify-center rounded-xl text-[#55606E] hover:bg-[#F3F4F2] hover:text-[#11161D] transition-colors cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="p-6 space-y-5 overflow-y-auto">
          <p className="text-sm text-[#323C48] leading-relaxed">
            When you purchase the <span className="font-semibold text-[#11161D]">{vehicleLabel}</span> from{' '}
            {dealershipName}, we hand over your vehicle&apos;s digital care profile directly to{' '}
            <span className="font-semibold text-[#11161D]">Dr. Spanner</span> at zero extra cost—so
            you never miss an important service date or renewal fine.
          </p>

          <div className="divide-y divide-[#EEF0F2] border border-[#E4E7EA] rounded-xl">
            <div className="flex items-start gap-3.5 p-4">
              <CalendarCheck className="w-5 h-5 text-[#0F6B4D] shrink-0 mt-0.5" />
              <div>
                <h3 className="text-sm font-semibold text-[#11161D]">
                  Service &amp; tune-up reminders
                </h3>
                <p className="text-xs text-[#55606E] mt-1 leading-relaxed">
                  Automatic WhatsApp heads-ups before your next 15,000 km or annual service interval
                  so your franchise service history stays intact.
                </p>
              </div>
            </div>

            <div className="flex items-start gap-3.5 p-4">
              <ShieldCheck className="w-5 h-5 text-[#0F6B4D] shrink-0 mt-0.5" />
              <div>
                <h3 className="text-sm font-semibold text-[#11161D]">
                  Licence disc renewal alerts
                </h3>
                <p className="text-xs text-[#55606E] mt-1 leading-relaxed">
                  Sent 30 days ahead of expiry ({licenceDiscValidUntil || 'verified at delivery'}) so
                  you stay road-legal with zero late penalties.
                </p>
              </div>
            </div>

            <div className="flex items-start gap-3.5 p-4">
              <CheckCircle2 className="w-5 h-5 text-[#0F6B4D] shrink-0 mt-0.5" />
              <div>
                <h3 className="text-sm font-semibold text-[#11161D]">
                  30-day delivery check-in
                </h3>
                <p className="text-xs text-[#55606E] mt-1 leading-relaxed">
                  A quick complimentary follow-up after your first month on the road to confirm
                  fluids, tyres, and everything in the cabin feels right.
                </p>
              </div>
            </div>
          </div>

          <p className="text-xs text-[#55606E]">
            Activated automatically once your vehicle handover is marked complete.
          </p>
        </div>

        <div className="px-6 py-4 bg-[#FAFAF8] border-t border-[#E4E7EA]">
          <button
            type="button"
            onClick={onClose}
            className="w-full h-11 rounded-xl bg-[#11161D] text-white text-sm font-medium hover:bg-[#232B35] transition-colors cursor-pointer"
          >
            Got it, back to vehicle
          </button>
        </div>
      </div>
    </div>
  );
}
