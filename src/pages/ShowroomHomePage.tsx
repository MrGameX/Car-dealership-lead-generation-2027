import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { ArrowRight, QrCode, Wrench } from 'lucide-react';
import { VehicleImage } from '../components/VehicleImage';
import { SEED_VEHICLE, SHOWROOM_IMAGE } from '../data/demoVehicle';
import { fetchVehicles } from '../services/firestoreService';
import type { Vehicle } from '../types';
import { calculateMonthlyRepayment, formatKm, formatZAR } from '../utils/finance';

export function ShowroomHomePage() {
  const [vehicles, setVehicles] = useState<Vehicle[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let active = true;
    fetchVehicles()
      .then((list) => {
        if (!active) return;
        if (list.length > 0) {
          setVehicles(list);
        } else {
          setVehicles([
            {
              ...SEED_VEHICLE,
              createdAt: new Date().toISOString(),
              updatedAt: new Date().toISOString(),
            },
          ]);
        }
      })
      .catch(() => {
        if (!active) return;
        setVehicles([
          {
            ...SEED_VEHICLE,
            createdAt: new Date().toISOString(),
            updatedAt: new Date().toISOString(),
          },
        ]);
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, []);

  return (
    <div className="min-h-screen bg-[#F7F7F5] flex flex-col">
      {/* Clean 3-zone Top Bar */}
      <header className="bg-white border-b border-[#E4E7EA]">
        <div className="max-w-6xl mx-auto px-4 sm:px-6 h-16 flex items-center justify-between gap-8">
          <Link
            to="/"
            className="font-display font-bold text-lg tracking-tight text-[#11161D] whitespace-nowrap shrink-0"
          >
            Cape Heritage Motors
          </Link>
          <nav className="hidden md:flex items-center gap-6 text-sm font-medium text-[#55606E]">
            <a href="#stock" className="hover:text-[#11161D] transition-colors whitespace-nowrap">
              Showroom Stock
            </a>
            <a href="#how-it-works" className="hover:text-[#11161D] transition-colors whitespace-nowrap">
              After-Hours QR
            </a>
            <Link to="/admin" className="hover:text-[#11161D] transition-colors whitespace-nowrap">
              Admin
            </Link>
          </nav>
          <Link
            to={`/v/${SEED_VEHICLE.id}`}
            className="h-9 px-4 rounded-xl bg-[#0F6B4D] hover:bg-[#0B543C] text-white text-xs font-semibold inline-flex items-center gap-1.5 whitespace-nowrap shrink-0 transition-colors"
          >
            View QR Demo
          </Link>
        </div>
      </header>

      <main className="flex-1 max-w-6xl w-full mx-auto px-4 sm:px-6 py-8 sm:py-12 space-y-12">
        {/* Hero Split */}
        <section className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-stretch">
          <div className="lg:col-span-5 flex flex-col justify-center space-y-5">
            <h1 className="text-3xl sm:text-4xl font-bold text-[#11161D] tracking-tight leading-[1.12]">
              Every parked car stays open for buyers after hours.
            </h1>
            <p className="text-[15px] text-[#4A5563] leading-relaxed max-w-[46ch]">
              Walk-past buyers scan the windshield QR code to inspect eNATIS Code 2 history,
              calculate ZAR instalments with trade-in, chat with a vehicle-grounded digital
              advisor, and send their exact quote to WhatsApp.
            </p>
            <div className="flex flex-wrap items-center gap-3 pt-1">
              <Link
                to={`/v/${vehicles[0]?.id || SEED_VEHICLE.id}`}
                className="h-11 px-5 rounded-xl bg-[#0F6B4D] hover:bg-[#0B543C] text-white text-sm font-semibold inline-flex items-center gap-2 transition-colors whitespace-nowrap"
              >
                Open live buyer page
                <ArrowRight className="w-4 h-4" />
              </Link>
              <Link
                to="/admin"
                className="h-11 px-5 rounded-xl bg-white border border-[#DCE1E6] hover:bg-[#FAFAF8] text-[#11161D] text-sm font-medium inline-flex items-center transition-colors whitespace-nowrap"
              >
                Admin portal
              </Link>
            </div>
          </div>

          <div className="lg:col-span-7 rounded-2xl overflow-hidden border border-[#E4E7EA] bg-white aspect-[16/10] lg:aspect-auto lg:min-h-[340px]">
            <VehicleImage
              src={SHOWROOM_IMAGE}
              alt="Cape Heritage Motors dusk showroom in Cape Town"
              className="w-full h-full object-cover"
            />
          </div>
        </section>

        {/* Showroom Stock */}
        <section id="stock" className="space-y-5">
          <div className="flex items-end justify-between gap-4 border-b border-[#E4E7EA] pb-3">
            <div>
              <h2 className="text-xl font-semibold text-[#11161D]">Current Showroom Stock</h2>
              <p className="text-xs text-[#55606E] mt-0.5">
                Tap any vehicle to open its public QR buyer page
              </p>
            </div>
          </div>

          {loading ? (
            <div className="py-12 text-center text-sm text-[#55606E]">Loading stock...</div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
              {vehicles.map((v) => {
                const estMonthly = calculateMonthlyRepayment(v.price, 30000, 0, 72, 11.75);
                return (
                  <Link
                    key={v.id}
                    to={`/v/${encodeURIComponent(v.id)}`}
                    className="group bg-white rounded-2xl border border-[#E4E7EA] overflow-hidden flex flex-col hover:shadow-md transition-all"
                  >
                    <div className="aspect-[16/10] bg-[#E8EBE8] overflow-hidden">
                      <VehicleImage
                        src={v.imageUrl}
                        alt={`${v.year} ${v.make} ${v.model}`}
                        className="w-full h-full object-cover group-hover:scale-[1.02] transition-transform duration-300"
                      />
                    </div>
                    <div className="p-5 flex-1 flex flex-col justify-between gap-4">
                      <div className="space-y-1.5">
                        <div className="flex items-center gap-2 text-xs text-[#55606E]">
                          <span
                            className={
                              v.status === 'Available'
                                ? 'text-[#0F6B4D] font-semibold'
                                : v.status === 'Reserved'
                                  ? 'text-[#9A5B13] font-semibold'
                                  : 'text-[#8B2635] font-semibold'
                            }
                          >
                            {v.status}
                          </span>
                          <span aria-hidden="true">·</span>
                          <span>{v.dealershipName}</span>
                        </div>
                        <h3 className="text-base font-semibold text-[#11161D] leading-snug">
                          {v.year} {v.make} {v.model}
                        </h3>
                        <p className="text-xs text-[#55606E] font-mono tabular-nums">
                          {formatKm(v.mileage)} · {v.transmission} · {v.fuelType}
                        </p>
                      </div>

                      <div className="pt-3 border-t border-[#EEF0F2] flex items-end justify-between gap-2">
                        <div>
                          <p className="font-mono tabular-nums text-lg font-semibold text-[#11161D]">
                            {formatZAR(v.price)}
                          </p>
                          <p className="text-[11px] text-[#55606E] font-mono tabular-nums">
                            est. {formatZAR(estMonthly)}/mo
                          </p>
                        </div>
                        <span className="text-xs font-semibold text-[#0F6B4D] inline-flex items-center gap-1">
                          Inspect
                          <ArrowRight className="w-3.5 h-3.5" />
                        </span>
                      </div>
                    </div>
                  </Link>
                );
              })}
            </div>
          )}
        </section>

        {/* How It Works */}
        <section
          id="how-it-works"
          className="grid grid-cols-1 md:grid-cols-3 gap-6 pt-4 border-t border-[#E4E7EA]"
        >
          <div className="space-y-2">
            <QrCode className="w-5 h-5 text-[#0F6B4D]" />
            <h3 className="text-sm font-semibold text-[#11161D]">01. Windshield QR Code</h3>
            <p className="text-xs text-[#55606E] leading-relaxed">
              Every car receives a unique printable QR card opening straight to its mobile page
              with zero app download or login barrier.
            </p>
          </div>
          <div className="space-y-2">
            <ArrowRight className="w-5 h-5 text-[#0F6B4D]" />
            <h3 className="text-sm font-semibold text-[#11161D]">02. Live Finance &amp; Chat</h3>
            <p className="text-xs text-[#55606E] leading-relaxed">
              Buyers model ZAR repayments, check Code 2 history, ask questions 24/7, and lock in
              their calculation to your lead inbox.
            </p>
          </div>
          <div className="space-y-2">
            <Wrench className="w-5 h-5 text-[#0F6B4D]" />
            <h3 className="text-sm font-semibold text-[#11161D]">03. Dr. Spanner Handover</h3>
            <p className="text-xs text-[#55606E] leading-relaxed">
              Once sold, export the vehicle record and maintenance schedule directly into Dr.
              Spanner for automated service and disc reminders.
            </p>
          </div>
        </section>
      </main>

      <footer className="border-t border-[#E4E7EA] bg-white py-5 px-4 sm:px-6">
        <div className="max-w-6xl mx-auto flex flex-wrap items-center justify-between gap-4 text-xs text-[#6B7684]">
          <span>Cape Heritage Digital Showroom · South Africa</span>
          <Link to="/admin" className="hover:text-[#11161D] transition-colors">
            Admin sign-in
          </Link>
        </div>
      </footer>
    </div>
  );
}
