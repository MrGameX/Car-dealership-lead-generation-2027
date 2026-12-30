import { useEffect, useMemo, useState } from 'react';
import { useParams } from 'react-router-dom';
import {
  CalendarCheck,
  CheckCircle2,
  ChevronRight,
  FileCheck2,
  MessageCircle,
  ShieldCheck,
  UserCheck,
  Wrench,
} from 'lucide-react';
import { DrSpannerModal } from '../components/DrSpannerModal';
import { FinanceCalculator } from '../components/FinanceCalculator';
import { LeadCaptureDrawer } from '../components/LeadCaptureDrawer';
import { SalesAssistantChat } from '../components/SalesAssistantChat';
import { VehicleImage } from '../components/VehicleImage';
import { SEED_VEHICLE, SEED_VEHICLE_ID, SHOWROOM_IMAGE } from '../data/demoVehicle';
import { fetchVehicleById } from '../services/firestoreService';
import type { Vehicle } from '../types';
import {
  buildFinanceSnapshot,
  formatKm,
  formatLicenceDate,
  formatZAR,
} from '../utils/finance';

export function PublicVehiclePage() {
  const { vehicleId } = useParams<{ vehicleId: string }>();
  const targetId = vehicleId || SEED_VEHICLE_ID;

  const [vehicle, setVehicle] = useState<Vehicle | null>(null);
  const [loading, setLoading] = useState(true);
  const [isSeedPreviewOnly, setIsSeedPreviewOnly] = useState(false);
  const [notFound, setNotFound] = useState(false);
  const [activePhoto, setActivePhoto] = useState<'exterior' | 'interior'>('exterior');

  // Shared finance calculator state synced live with Hero badge + Lead Drawer
  const [deposit, setDeposit] = useState(30000);
  const [tradeIn, setTradeIn] = useState(0);
  const [termMonths, setTermMonths] = useState<48 | 60 | 72>(72);
  const [interestRate, setInterestRate] = useState(11.75);

  const [spannerModalOpen, setSpannerModalOpen] = useState(false);
  const [leadDrawerOpen, setLeadDrawerOpen] = useState(false);

  useEffect(() => {
    let active = true;
    setLoading(true);
    setNotFound(false);
    setActivePhoto('exterior');

    fetchVehicleById(targetId)
      .then((found) => {
        if (!active) return;
        if (found) {
          setVehicle(found);
          setIsSeedPreviewOnly(false);
        } else if (targetId === SEED_VEHICLE_ID) {
          setVehicle({
            ...SEED_VEHICLE,
            createdAt: new Date().toISOString(),
            updatedAt: new Date().toISOString(),
          });
          setIsSeedPreviewOnly(true);
        } else {
          setVehicle(null);
          setNotFound(true);
        }
      })
      .catch(() => {
        if (!active) return;
        if (targetId === SEED_VEHICLE_ID) {
          setVehicle({
            ...SEED_VEHICLE,
            createdAt: new Date().toISOString(),
            updatedAt: new Date().toISOString(),
          });
          setIsSeedPreviewOnly(true);
        } else {
          setNotFound(true);
        }
      })
      .finally(() => {
        if (active) setLoading(false);
      });

    return () => {
      active = false;
    };
  }, [targetId]);

  const snapshot = useMemo(
    () =>
      buildFinanceSnapshot(
        vehicle?.price ?? 0,
        deposit,
        tradeIn,
        termMonths,
        interestRate
      ),
    [vehicle?.price, deposit, tradeIn, termMonths, interestRate]
  );

  if (loading) {
    return (
      <div className="min-h-screen bg-[#F7F7F5] flex flex-col items-center justify-center p-6">
        <div className="w-8 h-8 rounded-full border-2 border-[#0F6B4D] border-t-transparent animate-spin mb-3" />
        <p className="text-sm text-[#55606E]">Loading vehicle details...</p>
      </div>
    );
  }

  if (notFound || !vehicle) {
    return (
      <div className="min-h-screen bg-[#F7F7F5] flex items-center justify-center p-6">
        <div className="max-w-md w-full bg-white rounded-2xl border border-[#E4E7EA] p-8 text-center space-y-3">
          <h1 className="text-xl font-semibold text-[#11161D]">Vehicle no longer listed</h1>
          <p className="text-sm text-[#55606E]">
            This QR link may refer to a vehicle that has been removed from our showroom.
          </p>
          <a
            href="/"
            className="inline-flex items-center justify-center h-11 px-5 rounded-xl bg-[#0F6B4D] text-white text-sm font-semibold hover:bg-[#0B543C] transition-colors mt-2"
          >
            Browse current stock
          </a>
        </div>
      </div>
    );
  }

  const isCode2 = vehicle.codeStatus.toLowerCase().includes('code 2');
  const displayPhoto =
    activePhoto === 'interior' && vehicle.interiorImageUrl
      ? vehicle.interiorImageUrl
      : vehicle.imageUrl;

  const statusTone =
    vehicle.status === 'Available'
      ? 'text-[#0F6B4D]'
      : vehicle.status === 'Reserved'
        ? 'text-[#9A5B13]'
        : 'text-[#8B2635]';

  return (
    <div className="min-h-screen bg-[#F7F7F5] pb-24 lg:pb-12">
      {/* 1. Top Branding Bar (compact 56px sticky header, NO admin link or login prompt) */}
      <header className="sticky top-0 z-30 h-14 bg-white/95 backdrop-blur-md border-b border-[#E4E7EA]">
        <div className="max-w-6xl mx-auto h-full px-4 sm:px-6 flex items-center justify-between gap-4">
          <span className="font-display font-bold text-base sm:text-lg tracking-tight text-[#11161D] truncate">
            {vehicle.dealershipName}
          </span>
          <div className="flex items-center gap-2 shrink-0">
            <span className="relative flex h-2 w-2" aria-hidden="true">
              <span className="animate-pulse absolute inline-flex h-full w-full rounded-full bg-emerald-400 opacity-75" />
              <span className="relative inline-flex rounded-full h-2 w-2 bg-emerald-600" />
            </span>
            <span className="text-xs font-semibold text-[#0F6B4D] whitespace-nowrap">
              Online 24/7
            </span>
          </div>
        </div>
      </header>

      <main className="max-w-6xl mx-auto px-4 sm:px-6 pt-5 sm:pt-7 space-y-6">
        {/* 2. Hero Vehicle Card + Desktop Split */}
        <section className="grid grid-cols-1 lg:grid-cols-12 gap-5 lg:gap-6 items-stretch">
          {/* Image Gallery */}
          <div className="lg:col-span-7 bg-white rounded-2xl border border-[#E4E7EA] overflow-hidden flex flex-col">
            <div className="relative aspect-[16/10] lg:aspect-auto lg:flex-1 lg:min-h-[360px] bg-[#E8EBE8] overflow-hidden">
              <VehicleImage
                src={displayPhoto}
                alt={`${vehicle.year} ${vehicle.make} ${vehicle.model}`}
                className="w-full h-full object-cover"
              />
              {vehicle.status !== 'Available' && (
                <div className="absolute inset-0 bg-[#11161D]/45 flex items-center justify-center">
                  <span className="px-5 py-2 rounded-xl bg-white text-[#11161D] font-display font-bold text-sm tracking-wide">
                    {vehicle.status}
                  </span>
                </div>
              )}
            </div>

            {vehicle.interiorImageUrl && (
              <div className="px-4 py-3 border-t border-[#EEF0F2] flex items-center gap-2 bg-white">
                <button
                  type="button"
                  onClick={() => setActivePhoto('exterior')}
                  className={`min-h-[34px] px-3 rounded-lg text-xs font-medium transition-colors cursor-pointer ${
                    activePhoto === 'exterior'
                      ? 'bg-[#11161D] text-white'
                      : 'bg-[#F2F3F1] text-[#55606E] hover:text-[#11161D]'
                  }`}
                >
                  Exterior
                </button>
                <button
                  type="button"
                  onClick={() => setActivePhoto('interior')}
                  className={`min-h-[34px] px-3 rounded-lg text-xs font-medium transition-colors cursor-pointer ${
                    activePhoto === 'interior'
                      ? 'bg-[#11161D] text-white'
                      : 'bg-[#F2F3F1] text-[#55606E] hover:text-[#11161D]'
                  }`}
                >
                  Interior Cockpit
                </button>
              </div>
            )}
          </div>

          {/* Contiguous Purchase Summary */}
          <div className="lg:col-span-5 bg-white rounded-2xl border border-[#E4E7EA] p-5 sm:p-6 flex flex-col justify-between gap-6">
            <div className="space-y-4">
              <div className="flex items-center gap-2 text-xs text-[#55606E]">
                <span className={`font-semibold ${statusTone}`}>{vehicle.status}</span>
                <span aria-hidden="true">·</span>
                <span>{vehicle.dealershipName}</span>
              </div>

              <div>
                <h1 className="text-2xl sm:text-3xl font-bold text-[#11161D] tracking-tight leading-tight">
                  {vehicle.year} {vehicle.make} {vehicle.model}
                </h1>
                <div className="mt-3 flex flex-wrap items-baseline gap-x-4 gap-y-1">
                  <span className="font-mono tabular-nums text-3xl sm:text-[34px] font-semibold text-[#11161D]">
                    {formatZAR(vehicle.price)}
                  </span>
                </div>
              </div>

              {/* Live-synced monthly instalment readout */}
              <a
                href="#finance-calculator"
                className="flex items-center justify-between gap-3 rounded-xl bg-[#EAF5F0] hover:bg-[#DFEFE8] px-4 py-3 transition-colors"
              >
                <div>
                  <p className="text-[11px] font-medium text-[#0F6B4D]">
                    Estimated monthly instalment
                  </p>
                  <p className="font-mono tabular-nums text-lg font-semibold text-[#0B543C]">
                    {formatZAR(snapshot.estimatedMonthly)}
                    <span className="text-xs font-sans font-normal text-[#0F6B4D]"> / month</span>
                  </p>
                </div>
                <span className="text-xs font-semibold text-[#0F6B4D] inline-flex items-center gap-1 whitespace-nowrap">
                  Adjust
                  <ChevronRight className="w-3.5 h-3.5" />
                </span>
              </a>

              {/* Quick-stat specification row (clean unboxed hairline grid) */}
              <div className="grid grid-cols-2 gap-y-3 gap-x-4 pt-2 border-t border-[#EEF0F2]">
                <div>
                  <p className="text-[11px] text-[#6B7684]">Year</p>
                  <p className="text-sm font-semibold font-mono tabular-nums text-[#11161D]">
                    {vehicle.year}
                  </p>
                </div>
                <div>
                  <p className="text-[11px] text-[#6B7684]">Mileage</p>
                  <p className="text-sm font-semibold font-mono tabular-nums text-[#11161D]">
                    {formatKm(vehicle.mileage)}
                  </p>
                </div>
                <div>
                  <p className="text-[11px] text-[#6B7684]">Transmission</p>
                  <p className="text-sm font-semibold text-[#11161D]">{vehicle.transmission}</p>
                </div>
                <div>
                  <p className="text-[11px] text-[#6B7684]">Fuel</p>
                  <p className="text-sm font-semibold text-[#11161D]">{vehicle.fuelType}</p>
                </div>
              </div>
            </div>

            <div className="hidden lg:block pt-2">
              <button
                type="button"
                onClick={() => setLeadDrawerOpen(true)}
                className="w-full min-h-[50px] px-5 rounded-xl bg-[#0F6B4D] hover:bg-[#0B543C] text-white text-sm font-semibold flex items-center justify-center gap-2 transition-colors cursor-pointer"
              >
                <MessageCircle className="w-4 h-4" />
                Lock in Estimate via WhatsApp
              </button>
            </div>
          </div>
        </section>

        {/* 3. Trust & History Strip */}
        <section className="bg-white rounded-2xl border border-[#E4E7EA] overflow-hidden">
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 divide-y sm:divide-y-0 sm:divide-x divide-[#EEF0F2]">
            <div className="p-4 sm:p-5 flex items-start gap-3">
              <ShieldCheck
                className={`w-5 h-5 shrink-0 mt-0.5 ${isCode2 ? 'text-[#0F6B4D]' : 'text-[#9A5B13]'}`}
              />
              <div>
                <p className="text-[11px] text-[#6B7684]">Accident &amp; eNATIS Code</p>
                <p className="text-xs font-semibold text-[#11161D] mt-0.5 leading-snug">
                  {vehicle.codeStatus}
                </p>
              </div>
            </div>

            <div className="p-4 sm:p-5 flex items-start gap-3">
              <UserCheck className="w-5 h-5 text-[#0F6B4D] shrink-0 mt-0.5" />
              <div>
                <p className="text-[11px] text-[#6B7684]">Previous Owners</p>
                <p className="text-xs font-semibold text-[#11161D] mt-0.5">
                  {vehicle.previousOwners === 1
                    ? '1 Registered Owner'
                    : `${vehicle.previousOwners} Registered Owners`}
                </p>
              </div>
            </div>

            <div className="p-4 sm:p-5 flex items-start gap-3">
              <FileCheck2 className="w-5 h-5 text-[#0F6B4D] shrink-0 mt-0.5" />
              <div>
                <p className="text-[11px] text-[#6B7684]">Service History</p>
                <p className="text-xs font-semibold text-[#11161D] mt-0.5 leading-snug">
                  {vehicle.serviceHistory}
                </p>
              </div>
            </div>

            <div className="p-4 sm:p-5 flex items-start gap-3">
              <CalendarCheck className="w-5 h-5 text-[#0F6B4D] shrink-0 mt-0.5" />
              <div>
                <p className="text-[11px] text-[#6B7684]">Licence Disc</p>
                <p className="text-xs font-semibold text-[#11161D] mt-0.5 font-mono tabular-nums">
                  Valid until {formatLicenceDate(vehicle.licenceDiscValidUntil)}
                </p>
              </div>
            </div>

            {vehicle.drSpannerReady ? (
              <button
                type="button"
                onClick={() => setSpannerModalOpen(true)}
                className="p-4 sm:p-5 flex items-start gap-3 text-left bg-[#EAF5F0]/65 hover:bg-[#EAF5F0] transition-colors cursor-pointer w-full"
              >
                <Wrench className="w-5 h-5 text-[#0F6B4D] shrink-0 mt-0.5" />
                <div className="flex-1 min-w-0">
                  <p className="text-[11px] text-[#0F6B4D] font-medium">Post-sale care</p>
                  <p className="text-xs font-semibold text-[#0B543C] mt-0.5 flex items-center gap-1">
                    Dr. Spanner Ready
                    <ChevronRight className="w-3.5 h-3.5 shrink-0" />
                  </p>
                </div>
              </button>
            ) : (
              <div className="p-4 sm:p-5 flex items-start gap-3">
                <CheckCircle2 className="w-5 h-5 text-[#55606E] shrink-0 mt-0.5" />
                <div>
                  <p className="text-[11px] text-[#6B7684]">Inspection</p>
                  <p className="text-xs font-semibold text-[#11161D] mt-0.5">
                    110-Point Workshop Check
                  </p>
                </div>
              </div>
            )}
          </div>
        </section>

        {/* 4 & 5. Finance Calculator & Grounded AI Sales Assistant */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
          <div className="lg:col-span-6">
            <FinanceCalculator
              vehiclePrice={vehicle.price}
              deposit={deposit}
              tradeIn={tradeIn}
              termMonths={termMonths}
              interestRate={interestRate}
              snapshot={snapshot}
              onDepositChange={setDeposit}
              onTradeInChange={setTradeIn}
              onTermChange={setTermMonths}
              onInterestRateChange={setInterestRate}
              onLockInClick={() => setLeadDrawerOpen(true)}
            />
          </div>

          <div className="lg:col-span-6">
            <SalesAssistantChat
              vehicle={vehicle}
              onOpenLeadDrawer={() => setLeadDrawerOpen(true)}
            />
          </div>
        </div>

        {/* Dealership Heritage Story Section */}
        <section className="bg-white rounded-2xl border border-[#E4E7EA] overflow-hidden grid grid-cols-1 md:grid-cols-12 items-stretch">
          <div className="md:col-span-5 aspect-[16/10] md:aspect-auto md:min-h-[220px] bg-[#E8EBE8]">
            <VehicleImage
              src={SHOWROOM_IMAGE}
              alt={`${vehicle.dealershipName} showroom`}
              className="w-full h-full object-cover"
            />
          </div>
          <div className="md:col-span-7 p-6 sm:p-8 flex flex-col justify-center space-y-2.5">
            <p className="text-xs font-semibold text-[#0F6B4D]">About {vehicle.dealershipName}</p>
            <h2 className="text-xl font-semibold text-[#11161D]">
              Straightforward car buying, even after hours
            </h2>
            <p className="text-sm text-[#4A5563] leading-relaxed max-w-[62ch]">
              {vehicle.dealershipStory}
            </p>
          </div>
        </section>
      </main>

      {/* 6. Compact Sticky Bottom Lead Capture Bar on Mobile (64px; top 56px + bottom 64px stays <= 15% on tall phones) */}
      <div className="lg:hidden fixed bottom-0 left-0 right-0 z-30 h-16 bg-white/95 backdrop-blur-md border-t border-[#E4E7EA] px-4 flex items-center justify-between gap-3">
        <div className="min-w-0">
          <p className="text-[11px] text-[#55606E] truncate">Est. monthly</p>
          <p className="font-mono tabular-nums text-base font-semibold text-[#11161D] leading-tight">
            {formatZAR(snapshot.estimatedMonthly)}
            <span className="text-[11px] font-sans font-normal text-[#55606E]">/mo</span>
          </p>
        </div>
        <button
          type="button"
          onClick={() => setLeadDrawerOpen(true)}
          className="h-11 px-4 rounded-xl bg-[#0F6B4D] hover:bg-[#0B543C] active:scale-[0.98] text-white text-xs font-semibold inline-flex items-center gap-1.5 shrink-0 whitespace-nowrap transition-all cursor-pointer"
        >
          <MessageCircle className="w-4 h-4" />
          Lock in Estimate
        </button>
      </div>

      {/* Dr. Spanner Post-Sale Handover Modal */}
      <DrSpannerModal
        open={spannerModalOpen}
        onClose={() => setSpannerModalOpen(false)}
        dealershipName={vehicle.dealershipName}
        vehicleLabel={`${vehicle.year} ${vehicle.make} ${vehicle.model}`}
        licenceDiscValidUntil={formatLicenceDate(vehicle.licenceDiscValidUntil)}
      />

      {/* Pre-filled Lead Capture Bottom Sheet */}
      <LeadCaptureDrawer
        open={leadDrawerOpen}
        onClose={() => setLeadDrawerOpen(false)}
        vehicle={vehicle}
        snapshot={snapshot}
        isSeedPreviewOnly={isSeedPreviewOnly}
      />
    </div>
  );
}
