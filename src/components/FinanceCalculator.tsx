import { Calculator, MessageCircle } from 'lucide-react';
import type { FinanceSnapshot } from '../types';
import { formatZAR } from '../utils/finance';

interface FinanceCalculatorProps {
  vehiclePrice: number;
  deposit: number;
  tradeIn: number;
  termMonths: 48 | 60 | 72;
  interestRate: number;
  snapshot: FinanceSnapshot;
  onDepositChange: (val: number) => void;
  onTradeInChange: (val: number) => void;
  onTermChange: (val: 48 | 60 | 72) => void;
  onInterestRateChange: (val: number) => void;
  onLockInClick: () => void;
}

const TERMS: Array<48 | 60 | 72> = [48, 60, 72];

export function FinanceCalculator({
  vehiclePrice,
  deposit,
  tradeIn,
  termMonths,
  interestRate,
  snapshot,
  onDepositChange,
  onTradeInChange,
  onTermChange,
  onInterestRateChange,
  onLockInClick,
}: FinanceCalculatorProps) {
  const financedAmount = Math.max(0, vehiclePrice - snapshot.deposit - snapshot.tradeIn);
  const totalRepayment = snapshot.estimatedMonthly * termMonths;

  return (
    <section
      id="finance-calculator"
      className="bg-white rounded-2xl border border-[#E4E7EA] overflow-hidden"
    >
      <div className="px-5 py-4 sm:px-6 border-b border-[#E4E7EA] flex items-center justify-between gap-4">
        <div className="flex items-center gap-2.5">
          <Calculator className="w-4 h-4 text-[#0F6B4D] shrink-0" />
          <h2 className="text-base sm:text-lg font-semibold text-[#11161D]">
            Finance &amp; Trade-In Estimator
          </h2>
        </div>
        <span className="text-xs text-[#55606E] whitespace-nowrap">Indicative · ZAR</span>
      </div>

      <div className="p-5 sm:p-6 space-y-6">
        {/* Live repayment summary */}
        <div className="flex flex-col sm:flex-row sm:items-end sm:justify-between gap-3 pb-5 border-b border-[#EEF0F2]">
          <div>
            <p className="text-xs text-[#55606E] font-medium">Estimated monthly instalment</p>
            <div className="flex items-baseline gap-1.5 mt-1">
              <span className="font-mono tabular-nums text-3xl sm:text-4xl font-semibold text-[#11161D] tracking-tight">
                {formatZAR(snapshot.estimatedMonthly)}
              </span>
              <span className="text-sm text-[#55606E]">/ month</span>
            </div>
          </div>
          <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-[#55606E] font-mono tabular-nums">
            <span>Financed {formatZAR(financedAmount)}</span>
            <span aria-hidden="true">·</span>
            <span>{termMonths} mo</span>
            <span aria-hidden="true">·</span>
            <span>{snapshot.interestRate.toFixed(2)}% p.a.</span>
          </div>
        </div>

        {/* Cash Deposit Slider */}
        <div className="space-y-2.5">
          <div className="flex items-center justify-between gap-2">
            <label htmlFor="deposit-slider" className="text-sm font-medium text-[#11161D]">
              Cash deposit
            </label>
            <span className="font-mono tabular-nums text-sm font-semibold text-[#0F6B4D]">
              {formatZAR(deposit)}
            </span>
          </div>
          <input
            id="deposit-slider"
            type="range"
            min={0}
            max={100000}
            step={2500}
            value={deposit}
            onChange={(e) => onDepositChange(Number(e.target.value))}
            className="zar-slider"
          />
          <div className="flex justify-between text-[11px] text-[#6B7684] font-mono tabular-nums">
            <span>R 0</span>
            <span>R 50 000</span>
            <span>R 100 000</span>
          </div>
        </div>

        {/* Trade-In Value Slider */}
        <div className="space-y-2.5">
          <div className="flex items-center justify-between gap-2">
            <label htmlFor="tradein-slider" className="text-sm font-medium text-[#11161D]">
              Estimated trade-in value
            </label>
            <span className="font-mono tabular-nums text-sm font-semibold text-[#0F6B4D]">
              {formatZAR(tradeIn)}
            </span>
          </div>
          <input
            id="tradein-slider"
            type="range"
            min={0}
            max={150000}
            step={2500}
            value={tradeIn}
            onChange={(e) => onTradeInChange(Number(e.target.value))}
            className="zar-slider"
          />
          <div className="flex justify-between text-[11px] text-[#6B7684] font-mono tabular-nums">
            <span>R 0</span>
            <span>R 75 000</span>
            <span>R 150 000</span>
          </div>
        </div>

        {/* Term & Interest Rate */}
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-5 pt-1">
          <div className="space-y-2">
            <span className="block text-sm font-medium text-[#11161D]">Repayment term</span>
            <div className="grid grid-cols-3 gap-1.5 p-1 bg-[#F2F3F1] rounded-xl">
              {TERMS.map((term) => {
                const active = termMonths === term;
                return (
                  <button
                    key={term}
                    type="button"
                    onClick={() => onTermChange(term)}
                    className={`min-h-[42px] rounded-lg text-xs font-semibold font-mono tabular-nums transition-colors whitespace-nowrap cursor-pointer ${
                      active
                        ? 'bg-white text-[#11161D] shadow-sm'
                        : 'text-[#55606E] hover:text-[#11161D]'
                    }`}
                  >
                    {term} mo
                  </button>
                );
              })}
            </div>
          </div>

          <div className="space-y-2">
            <label htmlFor="interest-rate-input" className="block text-sm font-medium text-[#11161D]">
              Interest rate (% p.a.)
            </label>
            <div className="relative">
              <input
                id="interest-rate-input"
                type="number"
                step="0.25"
                min="0"
                max="35"
                value={interestRate}
                onChange={(e) => {
                  const val = Number(e.target.value);
                  onInterestRateChange(Number.isFinite(val) ? Math.max(0, Math.min(35, val)) : 0);
                }}
                className="w-full h-[50px] px-4 pr-10 rounded-xl border border-[#DCE1E6] bg-white font-mono tabular-nums text-sm font-semibold text-[#11161D] focus:outline-none focus:ring-2 focus:ring-[#0F6B4D]/25 focus:border-[#0F6B4D]"
              />
              <span className="absolute right-4 top-1/2 -translate-y-1/2 text-xs text-[#55606E] font-mono">
                %
              </span>
            </div>
          </div>
        </div>

        <button
          type="button"
          onClick={onLockInClick}
          className="w-full min-h-[50px] px-5 py-3 rounded-xl bg-[#0F6B4D] hover:bg-[#0B543C] active:scale-[0.99] text-white text-sm font-semibold flex items-center justify-center gap-2 transition-all cursor-pointer"
        >
          <MessageCircle className="w-4 h-4 shrink-0" />
          Lock in this Estimate via WhatsApp
        </button>

        <p className="text-[11px] text-[#6B7684] leading-relaxed">
          Estimate excludes initiation/admin fees and assumes no balloon payment. Total indicative
          repayment over {termMonths} months: <span className="font-mono tabular-nums">{formatZAR(totalRepayment)}</span>.
          Final approval and rate depend on bank credit profile.
        </p>
      </div>
    </section>
  );
}
