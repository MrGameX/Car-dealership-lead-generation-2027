import { useCallback, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  CheckCircle2,
  ExternalLink,
  Inbox,
  Lock,
  LogOut,
  MessageCircle,
  Pencil,
  Plus,
  QrCode,
  ShieldAlert,
  Trash2,
  Wrench,
} from 'lucide-react';
import { useAuth } from '../components/AuthProvider';
import { VehicleImage } from '../components/VehicleImage';
import { DrSpannerExportModal } from '../components/admin/DrSpannerExportModal';
import { QRCodeModal } from '../components/admin/QRCodeModal';
import { VehicleFormModal } from '../components/admin/VehicleFormModal';
import { ADMIN_EMAIL } from '../lib/firebase';
import {
  createVehicle,
  deleteVehicle,
  fetchLeads,
  fetchVehicles,
  recordDrSpannerExport,
  seedSampleVehicleIfNeeded,
  updateLeadStatus,
  updateVehicle,
  updateVehicleStatus,
} from '../services/firestoreService';
import type { Lead, LeadStatus, Vehicle, VehicleStatus } from '../types';
import {
  formatKm,
  formatTimestamp,
  formatWhatsAppHref,
  formatZAR,
} from '../utils/finance';

export function AdminPortalPage() {
  const { user, authReady, isAdmin, signInWithGoogle, signOut } = useAuth();

  const [tab, setTab] = useState<'inventory' | 'leads'>('inventory');
  const [vehicles, setVehicles] = useState<Vehicle[]>([]);
  const [leads, setLeads] = useState<Lead[]>([]);
  const [loadingData, setLoadingData] = useState(false);
  const [seeding, setSeeding] = useState(false);
  const [feedback, setFeedback] = useState('');
  const [errorMsg, setErrorMsg] = useState('');

  const [formOpen, setFormOpen] = useState(false);
  const [editingVehicle, setEditingVehicle] = useState<Vehicle | null>(null);
  const [qrVehicle, setQrVehicle] = useState<Vehicle | null>(null);
  const [exportVehicle, setExportVehicle] = useState<Vehicle | null>(null);
  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null);

  const refreshData = useCallback(async () => {
    if (!isAdmin) return;
    setLoadingData(true);
    setErrorMsg('');
    try {
      const [vList, lList] = await Promise.all([fetchVehicles(), fetchLeads()]);
      setVehicles(vList);
      setLeads(lList);
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'Could not load admin data.');
    } finally {
      setLoadingData(false);
    }
  }, [isAdmin]);

  useEffect(() => {
    if (authReady && isAdmin) {
      void refreshData();
    }
  }, [authReady, isAdmin, refreshData]);

  const showToast = (msg: string) => {
    setFeedback(msg);
    setTimeout(() => setFeedback(''), 3000);
  };

  const handleSeedDemo = async () => {
    setSeeding(true);
    setErrorMsg('');
    try {
      await seedSampleVehicleIfNeeded();
      await refreshData();
      showToast('Seeded 2021 VW Polo 1.0 TSI Comfortline DSG.');
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'Could not seed sample vehicle.');
    } finally {
      setSeeding(false);
    }
  };

  const handleSaveVehicle = async (
    id: string,
    data: Omit<Vehicle, 'id' | 'createdAt' | 'updatedAt'>,
    isNew: boolean
  ) => {
    if (isNew) {
      await createVehicle(id, data);
      showToast('Vehicle added to showroom.');
    } else if (editingVehicle) {
      await updateVehicle(editingVehicle, data);
      showToast('Vehicle details updated.');
    }
    await refreshData();
  };

  const handleStatusChange = async (vehicle: Vehicle, nextStatus: VehicleStatus) => {
    setErrorMsg('');
    try {
      await updateVehicleStatus(vehicle, nextStatus);
      const updated = { ...vehicle, status: nextStatus };
      setVehicles((prev) => prev.map((v) => (v.id === vehicle.id ? updated : v)));
      if (nextStatus === 'Sold') {
        setExportVehicle(updated);
      } else {
        showToast(`Status updated to ${nextStatus}.`);
      }
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'Could not update vehicle status.');
    }
  };

  const handleDeleteVehicle = async (vehicle: Vehicle) => {
    try {
      await deleteVehicle(vehicle.id);
      setConfirmDeleteId(null);
      setVehicles((prev) => prev.filter((v) => v.id !== vehicle.id));
      showToast('Vehicle removed.');
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'Could not delete vehicle.');
    }
  };

  const handleLeadStatusToggle = async (lead: Lead) => {
    const nextStatus: LeadStatus = lead.status === 'New' ? 'Contacted' : 'New';
    try {
      await updateLeadStatus(lead.id, nextStatus);
      setLeads((prev) =>
        prev.map((l) => (l.id === lead.id ? { ...l, status: nextStatus } : l))
      );
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'Could not update lead status.');
    }
  };

  const handleExportRecorded = async (vehicle: Vehicle, exportedAtIso: string) => {
    await recordDrSpannerExport(vehicle, exportedAtIso);
    setVehicles((prev) =>
      prev.map((v) =>
        v.id === vehicle.id ? { ...v, drSpannerExportedAt: exportedAtIso } : v
      )
    );
  };

  if (!authReady) {
    return (
      <div className="min-h-screen bg-[#F7F7F5] flex items-center justify-center p-6">
        <div className="w-8 h-8 rounded-full border-2 border-[#0F6B4D] border-t-transparent animate-spin" />
      </div>
    );
  }

  // Unauthenticated gate
  if (!user) {
    return (
      <div className="min-h-screen bg-[#F7F7F5] flex items-center justify-center p-6">
        <div className="w-full max-w-md bg-white rounded-2xl border border-[#E4E7EA] p-8 text-center space-y-5 shadow-sm">
          <div className="mx-auto w-12 h-12 rounded-2xl bg-[#EAF5F0] text-[#0F6B4D] flex items-center justify-center">
            <Lock className="w-6 h-6" />
          </div>
          <div className="space-y-1.5">
            <h1 className="text-xl font-bold text-[#11161D]">Private Admin Portal</h1>
            <p className="text-sm text-[#55606E] leading-relaxed">
              Sign in with your authorized Google account to manage dealership inventory, generate
              windshield QR codes, and follow up on after-hours leads.
            </p>
          </div>
          <button
            type="button"
            onClick={() => void signInWithGoogle()}
            className="w-full h-11 px-5 rounded-xl bg-[#11161D] hover:bg-[#232B35] text-white text-sm font-semibold transition-colors cursor-pointer"
          >
            Sign in with Google
          </button>
          <Link to="/" className="block text-xs text-[#55606E] hover:text-[#11161D]">
            Return to public showroom
          </Link>
        </div>
      </div>
    );
  }

  // Authenticated non-admin rejection screen
  if (!isAdmin) {
    return (
      <div className="min-h-screen bg-[#F7F7F5] flex items-center justify-center p-6">
        <div className="w-full max-w-md bg-white rounded-2xl border border-[#E4E7EA] p-8 text-center space-y-4 shadow-sm">
          <div className="mx-auto w-12 h-12 rounded-2xl bg-[#FDF4E7] text-[#9A5B13] flex items-center justify-center">
            <ShieldAlert className="w-6 h-6" />
          </div>
          <div className="space-y-1.5">
            <h1 className="text-xl font-bold text-[#11161D]">Access Restricted</h1>
            <p className="text-sm text-[#55606E] leading-relaxed">
              You are signed in as <strong className="text-[#11161D]">{user.email}</strong>. This
              managed dashboard is restricted strictly to the platform administrator ({ADMIN_EMAIL}).
            </p>
          </div>
          <div className="flex flex-col gap-2 pt-2">
            <button
              type="button"
              onClick={() => void signOut()}
              className="w-full h-11 rounded-xl bg-[#11161D] hover:bg-[#232B35] text-white text-sm font-semibold cursor-pointer"
            >
              Sign out and switch account
            </button>
            <Link
              to="/"
              className="w-full h-10 rounded-xl border border-[#DCE1E6] text-xs font-medium text-[#55606E] flex items-center justify-center hover:bg-[#FAFAF8]"
            >
              Back to public showroom
            </Link>
          </div>
        </div>
      </div>
    );
  }

  const availableCount = vehicles.filter((v) => v.status === 'Available').length;
  const soldCount = vehicles.filter((v) => v.status === 'Sold').length;
  const newLeadCount = leads.filter((l) => l.status === 'New').length;

  return (
    <div className="min-h-screen bg-[#F7F7F5]">
      {/* Clean 3-zone Admin Header */}
      <header className="sticky top-0 z-30 bg-white border-b border-[#E4E7EA]">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 h-16 flex items-center justify-between gap-6">
          <Link
            to="/admin"
            className="font-display font-bold text-lg tracking-tight text-[#11161D] whitespace-nowrap shrink-0"
          >
            Heritage Control
          </Link>

          <nav className="hidden md:flex items-center gap-6 text-sm font-medium">
            <button
              type="button"
              onClick={() => setTab('inventory')}
              className={`whitespace-nowrap cursor-pointer transition-colors ${
                tab === 'inventory'
                  ? 'text-[#0F6B4D] font-semibold'
                  : 'text-[#55606E] hover:text-[#11161D]'
              }`}
            >
              Inventory
            </button>
            <button
              type="button"
              onClick={() => setTab('leads')}
              className={`whitespace-nowrap cursor-pointer transition-colors ${
                tab === 'leads'
                  ? 'text-[#0F6B4D] font-semibold'
                  : 'text-[#55606E] hover:text-[#11161D]'
              }`}
            >
              Lead Inbox ({newLeadCount})
            </button>
            <Link
              to="/"
              className="text-[#55606E] hover:text-[#11161D] transition-colors whitespace-nowrap"
            >
              Showroom
            </Link>
          </nav>

          <div className="flex items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={() => {
                setEditingVehicle(null);
                setFormOpen(true);
              }}
              className="h-9 px-3.5 rounded-xl bg-[#0F6B4D] hover:bg-[#0B543C] text-white text-xs font-semibold inline-flex items-center gap-1.5 whitespace-nowrap transition-colors cursor-pointer"
            >
              <Plus className="w-3.5 h-3.5" />
              Add Vehicle
            </button>
            <button
              type="button"
              onClick={() => void signOut()}
              aria-label="Sign out"
              title={`Sign out (${user.email})`}
              className="h-9 w-9 rounded-xl border border-[#DCE1E6] text-[#55606E] hover:bg-[#F3F4F2] flex items-center justify-center cursor-pointer"
            >
              <LogOut className="w-4 h-4" />
            </button>
          </div>
        </div>
      </header>

      <main className="max-w-7xl mx-auto px-4 sm:px-6 py-6 sm:py-8 space-y-6">
        {/* Mobile Tab Switcher */}
        <div className="flex md:hidden items-center gap-1 p-1 bg-[#E9ECE9] rounded-xl">
          <button
            type="button"
            onClick={() => setTab('inventory')}
            className={`flex-1 h-9 rounded-lg text-xs font-semibold cursor-pointer ${
              tab === 'inventory' ? 'bg-white text-[#11161D] shadow-sm' : 'text-[#55606E]'
            }`}
          >
            Inventory ({vehicles.length})
          </button>
          <button
            type="button"
            onClick={() => setTab('leads')}
            className={`flex-1 h-9 rounded-lg text-xs font-semibold cursor-pointer ${
              tab === 'leads' ? 'bg-white text-[#11161D] shadow-sm' : 'text-[#55606E]'
            }`}
          >
            Leads ({newLeadCount} new)
          </button>
        </div>

        {/* KPI Strip */}
        <section className="grid grid-cols-2 lg:grid-cols-4 gap-4">
          <div className="bg-white rounded-2xl border border-[#E4E7EA] p-4 sm:p-5">
            <p className="text-xs text-[#55606E]">Total Stock</p>
            <p className="font-mono tabular-nums text-2xl font-semibold text-[#11161D] mt-1">
              {vehicles.length}
            </p>
          </div>
          <div className="bg-white rounded-2xl border border-[#E4E7EA] p-4 sm:p-5">
            <p className="text-xs text-[#55606E]">Available Now</p>
            <p className="font-mono tabular-nums text-2xl font-semibold text-[#0F6B4D] mt-1">
              {availableCount}
            </p>
          </div>
          <div className="bg-white rounded-2xl border border-[#E4E7EA] p-4 sm:p-5">
            <p className="text-xs text-[#55606E]">New Leads</p>
            <p className="font-mono tabular-nums text-2xl font-semibold text-[#11161D] mt-1">
              {newLeadCount}
            </p>
          </div>
          <div className="bg-white rounded-2xl border border-[#E4E7EA] p-4 sm:p-5">
            <p className="text-xs text-[#55606E]">Sold Handovers</p>
            <p className="font-mono tabular-nums text-2xl font-semibold text-[#11161D] mt-1">
              {soldCount}
            </p>
          </div>
        </section>

        {feedback && (
          <div className="rounded-xl bg-[#EAF5F0] border border-[#C6E4D8] px-4 py-3 text-xs font-medium text-[#0F6B4D] flex items-center gap-2">
            <CheckCircle2 className="w-4 h-4 shrink-0" />
            {feedback}
          </div>
        )}

        {errorMsg && (
          <div className="rounded-xl bg-[#FDF4E7] border border-[#F2DEC0] px-4 py-3 text-xs text-[#7C470D]">
            {errorMsg}
          </div>
        )}

        {/* Inventory Manager */}
        {tab === 'inventory' && (
          <section className="space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div>
                <h1 className="text-xl font-bold text-[#11161D]">Inventory Manager</h1>
                <p className="text-xs text-[#55606E] mt-0.5">
                  Manage multi-dealership stock, generate printable QR codes, and export sold cars to Dr. Spanner.
                </p>
              </div>
              {vehicles.length === 0 && !loadingData && (
                <button
                  type="button"
                  disabled={seeding}
                  onClick={() => void handleSeedDemo()}
                  className="h-10 px-4 rounded-xl bg-[#11161D] hover:bg-[#232B35] text-white text-xs font-semibold inline-flex items-center gap-1.5 cursor-pointer"
                >
                  <Plus className="w-3.5 h-3.5" />
                  {seeding ? 'Seeding...' : 'Seed 2021 VW Polo'}
                </button>
              )}
            </div>

            {loadingData ? (
              <div className="bg-white rounded-2xl border border-[#E4E7EA] py-12 text-center text-sm text-[#55606E]">
                Loading inventory...
              </div>
            ) : vehicles.length === 0 ? (
              <div className="bg-white rounded-2xl border border-[#E4E7EA] py-14 px-6 text-center space-y-4">
                <p className="text-base font-semibold text-[#11161D]">No vehicles in Firestore yet</p>
                <p className="text-sm text-[#55606E] max-w-md mx-auto">
                  Seed the demo 2021 VW Polo 1.0 TSI Comfortline DSG (R269,900 · 54,000 km · Code 2 · 1 Owner) to test QR generation, lead capture, and Dr. Spanner handover.
                </p>
                <div className="flex flex-wrap items-center justify-center gap-3">
                  <button
                    type="button"
                    disabled={seeding}
                    onClick={() => void handleSeedDemo()}
                    className="h-11 px-5 rounded-xl bg-[#0F6B4D] hover:bg-[#0B543C] text-white text-sm font-semibold cursor-pointer"
                  >
                    {seeding ? 'Seeding...' : 'Seed Sample VW Polo'}
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setEditingVehicle(null);
                      setFormOpen(true);
                    }}
                    className="h-11 px-5 rounded-xl border border-[#DCE1E6] text-sm font-medium text-[#11161D] hover:bg-[#FAFAF8] cursor-pointer"
                  >
                    Add Custom Vehicle
                  </button>
                </div>
              </div>
            ) : (
              <div className="space-y-4">
                {vehicles.map((v) => (
                  <article
                    key={v.id}
                    className="bg-white rounded-2xl border border-[#E4E7EA] p-4 sm:p-5 flex flex-col lg:flex-row lg:items-center gap-5"
                  >
                    <div className="w-full lg:w-44 aspect-[16/10] rounded-xl overflow-hidden bg-[#E8EBE8] shrink-0">
                      <VehicleImage
                        src={v.imageUrl}
                        alt={`${v.year} ${v.make} ${v.model}`}
                        className="w-full h-full object-cover"
                      />
                    </div>

                    <div className="flex-1 min-w-0 space-y-1.5">
                      <div className="flex flex-wrap items-center gap-2 text-xs text-[#55606E]">
                        <span>{v.dealershipName}</span>
                        <span aria-hidden="true">·</span>
                        <span>{v.codeStatus}</span>
                        <span aria-hidden="true">·</span>
                        <span>{v.previousOwners === 1 ? '1 owner' : `${v.previousOwners} owners`}</span>
                      </div>
                      <h2 className="text-base font-semibold text-[#11161D] leading-snug">
                        {v.year} {v.make} {v.model}
                      </h2>
                      <p className="text-sm font-mono tabular-nums text-[#11161D] font-semibold">
                        {formatZAR(v.price)}
                        <span className="text-xs font-sans font-normal text-[#55606E] ml-2">
                          {formatKm(v.mileage)} · {v.transmission} · {v.fuelType}
                        </span>
                      </p>
                      {v.drSpannerExportedAt && (
                        <p className="text-[11px] text-[#0F6B4D] font-medium">
                          Exported to Dr. Spanner · {formatTimestamp(v.drSpannerExportedAt)}
                        </p>
                      )}
                    </div>

                    <div className="flex flex-wrap items-center gap-2 shrink-0">
                      <select
                        aria-label={`Status for ${v.year} ${v.make} ${v.model}`}
                        value={v.status}
                        onChange={(e) =>
                          void handleStatusChange(v, e.target.value as VehicleStatus)
                        }
                        className={`h-9 px-3 rounded-xl border text-xs font-semibold bg-white cursor-pointer focus:outline-none focus:ring-2 focus:ring-[#0F6B4D]/25 ${
                          v.status === 'Available'
                            ? 'border-[#BFE0D2] text-[#0F6B4D]'
                            : v.status === 'Reserved'
                              ? 'border-[#F0D9B5] text-[#9A5B13]'
                              : 'border-[#E6C5CA] text-[#8B2635]'
                        }`}
                      >
                        <option value="Available">Available</option>
                        <option value="Reserved">Reserved</option>
                        <option value="Sold">Sold</option>
                      </select>

                      {v.status === 'Sold' && (
                        <button
                          type="button"
                          onClick={() => setExportVehicle(v)}
                          className="h-9 px-3 rounded-xl bg-[#0F6B4D] hover:bg-[#0B543C] text-white text-xs font-semibold inline-flex items-center gap-1.5 whitespace-nowrap cursor-pointer"
                        >
                          <Wrench className="w-3.5 h-3.5" />
                          Export to Dr. Spanner
                        </button>
                      )}

                      <button
                        type="button"
                        onClick={() => setQrVehicle(v)}
                        className="h-9 px-3 rounded-xl border border-[#DCE1E6] hover:bg-[#F7F7F5] text-xs font-medium text-[#11161D] inline-flex items-center gap-1.5 cursor-pointer"
                      >
                        <QrCode className="w-3.5 h-3.5" />
                        QR Code
                      </button>

                      <Link
                        to={`/v/${encodeURIComponent(v.id)}`}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="h-9 w-9 rounded-xl border border-[#DCE1E6] hover:bg-[#F7F7F5] text-[#55606E] flex items-center justify-center"
                        title="Open public buyer page"
                        aria-label="Open public buyer page"
                      >
                        <ExternalLink className="w-3.5 h-3.5" />
                      </Link>

                      <button
                        type="button"
                        onClick={() => {
                          setEditingVehicle(v);
                          setFormOpen(true);
                        }}
                        className="h-9 w-9 rounded-xl border border-[#DCE1E6] hover:bg-[#F7F7F5] text-[#55606E] flex items-center justify-center cursor-pointer"
                        title="Edit vehicle"
                        aria-label="Edit vehicle"
                      >
                        <Pencil className="w-3.5 h-3.5" />
                      </button>

                      {confirmDeleteId === v.id ? (
                        <div className="inline-flex items-center gap-1.5">
                          <button
                            type="button"
                            onClick={() => void handleDeleteVehicle(v)}
                            className="h-9 px-2.5 rounded-xl bg-[#B42318] text-white text-xs font-semibold cursor-pointer"
                          >
                            Confirm
                          </button>
                          <button
                            type="button"
                            onClick={() => setConfirmDeleteId(null)}
                            className="h-9 px-2.5 rounded-xl border border-[#DCE1E6] text-xs font-medium text-[#55606E] cursor-pointer"
                          >
                            Cancel
                          </button>
                        </div>
                      ) : (
                        <button
                          type="button"
                          onClick={() => setConfirmDeleteId(v.id)}
                          className="h-9 w-9 rounded-xl border border-[#DCE1E6] hover:bg-[#FDF2F2] hover:text-[#B42318] text-[#55606E] flex items-center justify-center cursor-pointer"
                          title="Delete vehicle"
                          aria-label="Delete vehicle"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      )}
                    </div>
                  </article>
                ))}
              </div>
            )}
          </section>
        )}

        {/* Lead Inbox */}
        {tab === 'leads' && (
          <section className="space-y-4">
            <div>
              <h1 className="text-xl font-bold text-[#11161D]">After-Hours Lead Inbox</h1>
              <p className="text-xs text-[#55606E] mt-0.5">
                Incoming buyer enquiries with exact saved finance snapshots and 1-click WhatsApp follow-up.
              </p>
            </div>

            {loadingData ? (
              <div className="bg-white rounded-2xl border border-[#E4E7EA] py-12 text-center text-sm text-[#55606E]">
                Loading leads...
              </div>
            ) : leads.length === 0 ? (
              <div className="bg-white rounded-2xl border border-[#E4E7EA] py-14 px-6 text-center space-y-2">
                <Inbox className="w-8 h-8 mx-auto text-[#8993A0] mb-1" />
                <p className="text-base font-semibold text-[#11161D]">No leads yet</p>
                <p className="text-sm text-[#55606E] max-w-md mx-auto">
                  When a buyer locks in a finance estimate from a vehicle&apos;s QR landing page, it will appear right here.
                </p>
              </div>
            ) : (
              <div className="space-y-3">
                {leads.map((lead) => {
                  const replyMessage = [
                    `Hi ${lead.buyerName}, following up regarding the ${lead.vehicleSummary} you checked out.`,
                    `You saved an estimate of ${formatZAR(lead.financeSnapshot.estimatedMonthly)}/mo`,
                    `(Deposit ${formatZAR(lead.financeSnapshot.deposit)}, Trade-in ${formatZAR(lead.financeSnapshot.tradeIn)}, ${lead.financeSnapshot.termMonths} mo at ${lead.financeSnapshot.interestRate.toFixed(2)}%).`,
                    `Would you like to book a quick viewing or send trade-in photos?`,
                  ].join(' ');

                  return (
                    <article
                      key={lead.id}
                      className="bg-white rounded-2xl border border-[#E4E7EA] p-5 flex flex-col lg:flex-row lg:items-center justify-between gap-4"
                    >
                      <div className="space-y-1.5 min-w-0">
                        <div className="flex flex-wrap items-center gap-2 text-xs">
                          <span
                            className={
                              lead.status === 'New'
                                ? 'font-semibold text-[#0F6B4D]'
                                : 'font-medium text-[#55606E]'
                            }
                          >
                            {lead.status}
                          </span>
                          <span aria-hidden="true" className="text-[#8993A0]">
                            ·
                          </span>
                          <span className="text-[#55606E]">{formatTimestamp(lead.createdAt)}</span>
                          <span aria-hidden="true" className="text-[#8993A0]">
                            ·
                          </span>
                          <span className="text-[#55606E]">{lead.preferredContactTime}</span>
                        </div>

                        <h2 className="text-base font-semibold text-[#11161D]">
                          {lead.buyerName}{' '}
                          <span className="font-mono text-xs font-normal text-[#55606E] ml-1.5">
                            {lead.whatsappNumber}
                          </span>
                        </h2>

                        <p className="text-sm text-[#323C48]">{lead.vehicleSummary}</p>

                        <p className="text-xs font-mono tabular-nums text-[#55606E]">
                          Est. <strong className="text-[#0F6B4D]">{formatZAR(lead.financeSnapshot.estimatedMonthly)}/mo</strong>{' '}
                          · Dep {formatZAR(lead.financeSnapshot.deposit)} · Trade{' '}
                          {formatZAR(lead.financeSnapshot.tradeIn)} · {lead.financeSnapshot.termMonths} mo ·{' '}
                          {lead.financeSnapshot.interestRate.toFixed(2)}%
                        </p>
                      </div>

                      <div className="flex flex-wrap items-center gap-2 shrink-0">
                        <button
                          type="button"
                          onClick={() => void handleLeadStatusToggle(lead)}
                          className="h-10 px-3.5 rounded-xl border border-[#DCE1E6] hover:bg-[#F7F7F5] text-xs font-medium text-[#11161D] cursor-pointer whitespace-nowrap"
                        >
                          {lead.status === 'New' ? 'Mark Contacted' : 'Reopen as New'}
                        </button>
                        <a
                          href={formatWhatsAppHref(lead.whatsappNumber, replyMessage)}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="h-10 px-4 rounded-xl bg-[#0F6B4D] hover:bg-[#0B543C] text-white text-xs font-semibold inline-flex items-center gap-1.5 whitespace-nowrap transition-colors"
                        >
                          <MessageCircle className="w-3.5 h-3.5" />
                          Message on WhatsApp
                        </a>
                      </div>
                    </article>
                  );
                })}
              </div>
            )}
          </section>
        )}
      </main>

      <VehicleFormModal
        open={formOpen}
        editingVehicle={editingVehicle}
        onClose={() => setFormOpen(false)}
        onSave={handleSaveVehicle}
      />

      <QRCodeModal vehicle={qrVehicle} onClose={() => setQrVehicle(null)} />

      <DrSpannerExportModal
        vehicle={exportVehicle}
        onClose={() => setExportVehicle(null)}
        onExportRecorded={handleExportRecorded}
      />
    </div>
  );
}
