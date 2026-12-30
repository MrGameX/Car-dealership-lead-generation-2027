import { useEffect, useState } from 'react';
import { X } from 'lucide-react';
import { DEMO_HERO_IMAGE, DEMO_INTERIOR_IMAGE } from '../../data/demoVehicle';
import type { Vehicle, VehicleStatus } from '../../types';
import { isValidSafeImageUrl, slugifyVehicleId } from '../../utils/validation';

interface VehicleFormModalProps {
  open: boolean;
  editingVehicle: Vehicle | null;
  onClose: () => void;
  onSave: (
    id: string,
    data: Omit<Vehicle, 'id' | 'createdAt' | 'updatedAt'>,
    isNew: boolean
  ) => Promise<void>;
}

const DEFAULT_STORY =
  'Founded in Claremont, Cape Town in 1998, Cape Heritage Motors is a family-run independent showroom built on honest paperwork and hand-picked Western Cape vehicles. Every car undergoes a 110-point workshop inspection, full eNATIS verification, and leaves our floor with transparent service records and complimentary Dr. Spanner post-sale care reminders.';

export function VehicleFormModal({
  open,
  editingVehicle,
  onClose,
  onSave,
}: VehicleFormModalProps) {
  const [dealershipName, setDealershipName] = useState('Cape Heritage Motors');
  const [dealershipStory, setDealershipStory] = useState(DEFAULT_STORY);
  const [dealershipWhatsApp, setDealershipWhatsApp] = useState('+27 21 555 0192');
  const [make, setMake] = useState('');
  const [model, setModel] = useState('');
  const [year, setYear] = useState(2022);
  const [price, setPrice] = useState(269900);
  const [mileage, setMileage] = useState(48000);
  const [transmission, setTransmission] = useState('DSG Automatic');
  const [fuelType, setFuelType] = useState('Petrol');
  const [codeStatus, setCodeStatus] = useState('Code 2 - Clean / Accident-Free');
  const [previousOwners, setPreviousOwners] = useState(1);
  const [serviceHistory, setServiceHistory] = useState('Full Franchise Service History');
  const [licenceDiscValidUntil, setLicenceDiscValidUntil] = useState('2027-08-31');
  const [imageUrl, setImageUrl] = useState(DEMO_HERO_IMAGE);
  const [interiorImageUrl, setInteriorImageUrl] = useState(DEMO_INTERIOR_IMAGE);
  const [status, setStatus] = useState<VehicleStatus>('Available');
  const [drSpannerReady, setDrSpannerReady] = useState(true);
  const [saving, setSaving] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');

  useEffect(() => {
    if (!open) return;
    if (editingVehicle) {
      setDealershipName(editingVehicle.dealershipName);
      setDealershipStory(editingVehicle.dealershipStory);
      setDealershipWhatsApp(editingVehicle.dealershipWhatsApp);
      setMake(editingVehicle.make);
      setModel(editingVehicle.model);
      setYear(editingVehicle.year);
      setPrice(editingVehicle.price);
      setMileage(editingVehicle.mileage);
      setTransmission(editingVehicle.transmission);
      setFuelType(editingVehicle.fuelType);
      setCodeStatus(editingVehicle.codeStatus);
      setPreviousOwners(editingVehicle.previousOwners);
      setServiceHistory(editingVehicle.serviceHistory);
      setLicenceDiscValidUntil(editingVehicle.licenceDiscValidUntil);
      setImageUrl(editingVehicle.imageUrl);
      setInteriorImageUrl(editingVehicle.interiorImageUrl || '');
      setStatus(editingVehicle.status);
      setDrSpannerReady(editingVehicle.drSpannerReady);
    } else {
      setDealershipName('Cape Heritage Motors');
      setDealershipStory(DEFAULT_STORY);
      setDealershipWhatsApp('+27 21 555 0192');
      setMake('');
      setModel('');
      setYear(2022);
      setPrice(289900);
      setMileage(42000);
      setTransmission('Automatic');
      setFuelType('Petrol');
      setCodeStatus('Code 2 - Clean / Accident-Free');
      setPreviousOwners(1);
      setServiceHistory('Full Franchise Service History');
      setLicenceDiscValidUntil('2027-08-31');
      setImageUrl(DEMO_HERO_IMAGE);
      setInteriorImageUrl('');
      setStatus('Available');
      setDrSpannerReady(true);
    }
    setErrorMsg('');
  }, [open, editingVehicle]);

  if (!open) return null;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg('');

    if (!make.trim() || !model.trim()) {
      setErrorMsg('Please enter both the vehicle make and model.');
      return;
    }
    if (!isValidSafeImageUrl(imageUrl)) {
      setErrorMsg('Primary image URL must start with https://, http://, or /src/assets/.');
      return;
    }
    if (interiorImageUrl.trim() && !isValidSafeImageUrl(interiorImageUrl)) {
      setErrorMsg('Interior image URL must start with https://, http://, or /src/assets/.');
      return;
    }
    if (dealershipStory.trim().length < 10) {
      setErrorMsg('Please include a short dealership story (at least 10 characters).');
      return;
    }

    const id = editingVehicle ? editingVehicle.id : slugifyVehicleId(year, make, model);
    setSaving(true);
    try {
      await onSave(
        id,
        {
          dealershipName: dealershipName.trim(),
          dealershipStory: dealershipStory.trim(),
          dealershipWhatsApp: dealershipWhatsApp.trim(),
          make: make.trim(),
          model: model.trim(),
          year: Number(year),
          price: Number(price),
          mileage: Number(mileage),
          transmission: transmission.trim(),
          fuelType: fuelType.trim(),
          codeStatus: codeStatus.trim(),
          previousOwners: Number(previousOwners),
          serviceHistory: serviceHistory.trim(),
          licenceDiscValidUntil: licenceDiscValidUntil.trim(),
          imageUrl: imageUrl.trim(),
          interiorImageUrl: interiorImageUrl.trim() || undefined,
          status,
          drSpannerReady,
          drSpannerExportedAt: editingVehicle?.drSpannerExportedAt,
        },
        !editingVehicle
      );
      onClose();
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'Could not save vehicle.');
    } finally {
      setSaving(false);
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-[#11161D]/55 backdrop-blur-[2px] p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="vehicle-form-title"
      onClick={onClose}
    >
      <div
        className="w-full max-w-2xl bg-white rounded-2xl border border-[#E4E7EA] shadow-2xl max-h-[92vh] flex flex-col overflow-hidden"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center justify-between px-6 py-4 border-b border-[#E4E7EA]">
          <h2 id="vehicle-form-title" className="text-base font-semibold text-[#11161D]">
            {editingVehicle ? `Edit ${editingVehicle.year} ${editingVehicle.make} ${editingVehicle.model}` : 'Add New Vehicle'}
          </h2>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close vehicle form"
            className="min-h-[36px] min-w-[36px] flex items-center justify-center rounded-lg text-[#55606E] hover:bg-[#F3F4F2] cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <form onSubmit={(e) => void handleSubmit(e)} className="p-6 overflow-y-auto space-y-5">
          {errorMsg && (
            <div className="rounded-xl bg-[#FDF4E7] border border-[#F2DEC0] px-4 py-3 text-xs text-[#7C470D]">
              {errorMsg}
            </div>
          )}

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            <div className="space-y-1.5">
              <label className="block text-xs font-medium text-[#11161D]">Make</label>
              <input
                type="text"
                required
                maxLength={60}
                value={make}
                onChange={(e) => setMake(e.target.value)}
                placeholder="e.g. VW"
                className="w-full h-10 px-3.5 rounded-xl border border-[#DCE1E6] text-sm focus:outline-none focus:ring-2 focus:ring-[#0F6B4D]/25 focus:border-[#0F6B4D]"
              />
            </div>
            <div className="space-y-1.5 sm:col-span-2">
              <label className="block text-xs font-medium text-[#11161D]">Model &amp; Trim</label>
              <input
                type="text"
                required
                maxLength={120}
                value={model}
                onChange={(e) => setModel(e.target.value)}
                placeholder="e.g. Polo 1.0 TSI Comfortline DSG"
                className="w-full h-10 px-3.5 rounded-xl border border-[#DCE1E6] text-sm focus:outline-none focus:ring-2 focus:ring-[#0F6B4D]/25 focus:border-[#0F6B4D]"
              />
            </div>
          </div>

          <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
            <div className="space-y-1.5">
              <label className="block text-xs font-medium text-[#11161D]">Year</label>
              <input
                type="number"
                min={1980}
                max={2030}
                required
                value={year}
                onChange={(e) => setYear(Number(e.target.value))}
                className="w-full h-10 px-3.5 rounded-xl border border-[#DCE1E6] text-sm font-mono tabular-nums focus:outline-none focus:ring-2 focus:ring-[#0F6B4D]/25 focus:border-[#0F6B4D]"
              />
            </div>
            <div className="space-y-1.5">
              <label className="block text-xs font-medium text-[#11161D]">Price (ZAR)</label>
              <input
                type="number"
                min={1000}
                max={50000000}
                required
                value={price}
                onChange={(e) => setPrice(Number(e.target.value))}
                className="w-full h-10 px-3.5 rounded-xl border border-[#DCE1E6] text-sm font-mono tabular-nums focus:outline-none focus:ring-2 focus:ring-[#0F6B4D]/25 focus:border-[#0F6B4D]"
              />
            </div>
            <div className="space-y-1.5">
              <label className="block text-xs font-medium text-[#11161D]">Mileage (km)</label>
              <input
                type="number"
                min={0}
                max={2000000}
                required
                value={mileage}
                onChange={(e) => setMileage(Number(e.target.value))}
                className="w-full h-10 px-3.5 rounded-xl border border-[#DCE1E6] text-sm font-mono tabular-nums focus:outline-none focus:ring-2 focus:ring-[#0F6B4D]/25 focus:border-[#0F6B4D]"
              />
            </div>
            <div className="space-y-1.5">
              <label className="block text-xs font-medium text-[#11161D]">Status</label>
              <select
                value={status}
                onChange={(e) => setStatus(e.target.value as VehicleStatus)}
                className="w-full h-10 px-3 rounded-xl border border-[#DCE1E6] text-sm bg-white focus:outline-none focus:ring-2 focus:ring-[#0F6B4D]/25 focus:border-[#0F6B4D]"
              >
                <option value="Available">Available</option>
                <option value="Reserved">Reserved</option>
                <option value="Sold">Sold</option>
              </select>
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            <div className="space-y-1.5">
              <label className="block text-xs font-medium text-[#11161D]">Transmission</label>
              <input
                type="text"
                required
                maxLength={40}
                value={transmission}
                onChange={(e) => setTransmission(e.target.value)}
                className="w-full h-10 px-3.5 rounded-xl border border-[#DCE1E6] text-sm focus:outline-none focus:ring-2 focus:ring-[#0F6B4D]/25 focus:border-[#0F6B4D]"
              />
            </div>
            <div className="space-y-1.5">
              <label className="block text-xs font-medium text-[#11161D]">Fuel Type</label>
              <select
                value={fuelType}
                onChange={(e) => setFuelType(e.target.value)}
                className="w-full h-10 px-3 rounded-xl border border-[#DCE1E6] text-sm bg-white focus:outline-none focus:ring-2 focus:ring-[#0F6B4D]/25 focus:border-[#0F6B4D]"
              >
                <option value="Petrol">Petrol</option>
                <option value="Diesel">Diesel</option>
                <option value="Hybrid">Hybrid</option>
                <option value="Electric">Electric</option>
              </select>
            </div>
            <div className="space-y-1.5">
              <label className="block text-xs font-medium text-[#11161D]">Previous Owners</label>
              <input
                type="number"
                min={0}
                max={20}
                required
                value={previousOwners}
                onChange={(e) => setPreviousOwners(Number(e.target.value))}
                className="w-full h-10 px-3.5 rounded-xl border border-[#DCE1E6] text-sm font-mono tabular-nums focus:outline-none focus:ring-2 focus:ring-[#0F6B4D]/25 focus:border-[#0F6B4D]"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div className="space-y-1.5">
              <label className="block text-xs font-medium text-[#11161D]">eNATIS Code Status</label>
              <input
                type="text"
                required
                maxLength={120}
                value={codeStatus}
                onChange={(e) => setCodeStatus(e.target.value)}
                placeholder="Code 2 - Clean / Accident-Free"
                className="w-full h-10 px-3.5 rounded-xl border border-[#DCE1E6] text-sm focus:outline-none focus:ring-2 focus:ring-[#0F6B4D]/25 focus:border-[#0F6B4D]"
              />
            </div>
            <div className="space-y-1.5">
              <label className="block text-xs font-medium text-[#11161D]">Licence Disc Valid Until</label>
              <input
                type="date"
                required
                value={licenceDiscValidUntil}
                onChange={(e) => setLicenceDiscValidUntil(e.target.value)}
                className="w-full h-10 px-3.5 rounded-xl border border-[#DCE1E6] text-sm font-mono focus:outline-none focus:ring-2 focus:ring-[#0F6B4D]/25 focus:border-[#0F6B4D]"
              />
            </div>
          </div>

          <div className="space-y-1.5">
            <label className="block text-xs font-medium text-[#11161D]">Service History</label>
            <input
              type="text"
              required
              maxLength={200}
              value={serviceHistory}
              onChange={(e) => setServiceHistory(e.target.value)}
              placeholder="Full Franchise Service History (VW Agents)"
              className="w-full h-10 px-3.5 rounded-xl border border-[#DCE1E6] text-sm focus:outline-none focus:ring-2 focus:ring-[#0F6B4D]/25 focus:border-[#0F6B4D]"
            />
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div className="space-y-1.5">
              <label className="block text-xs font-medium text-[#11161D]">Exterior Photo URL</label>
              <input
                type="text"
                required
                maxLength={500}
                value={imageUrl}
                onChange={(e) => setImageUrl(e.target.value)}
                className="w-full h-10 px-3.5 rounded-xl border border-[#DCE1E6] text-xs font-mono focus:outline-none focus:ring-2 focus:ring-[#0F6B4D]/25 focus:border-[#0F6B4D]"
              />
            </div>
            <div className="space-y-1.5">
              <label className="block text-xs font-medium text-[#11161D]">Interior Photo URL (optional)</label>
              <input
                type="text"
                maxLength={500}
                value={interiorImageUrl}
                onChange={(e) => setInteriorImageUrl(e.target.value)}
                className="w-full h-10 px-3.5 rounded-xl border border-[#DCE1E6] text-xs font-mono focus:outline-none focus:ring-2 focus:ring-[#0F6B4D]/25 focus:border-[#0F6B4D]"
              />
            </div>
          </div>

          <div className="pt-2 border-t border-[#EEF0F2] grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div className="space-y-1.5">
              <label className="block text-xs font-medium text-[#11161D]">Dealership Name</label>
              <input
                type="text"
                required
                maxLength={100}
                value={dealershipName}
                onChange={(e) => setDealershipName(e.target.value)}
                className="w-full h-10 px-3.5 rounded-xl border border-[#DCE1E6] text-sm focus:outline-none focus:ring-2 focus:ring-[#0F6B4D]/25 focus:border-[#0F6B4D]"
              />
            </div>
            <div className="space-y-1.5">
              <label className="block text-xs font-medium text-[#11161D]">Dealership WhatsApp</label>
              <input
                type="text"
                required
                maxLength={24}
                value={dealershipWhatsApp}
                onChange={(e) => setDealershipWhatsApp(e.target.value)}
                className="w-full h-10 px-3.5 rounded-xl border border-[#DCE1E6] text-sm font-mono focus:outline-none focus:ring-2 focus:ring-[#0F6B4D]/25 focus:border-[#0F6B4D]"
              />
            </div>
          </div>

          <div className="space-y-1.5">
            <label className="block text-xs font-medium text-[#11161D]">
              Dealership Heritage Story (grounds the AI sales advisor)
            </label>
            <textarea
              required
              rows={3}
              maxLength={2000}
              value={dealershipStory}
              onChange={(e) => setDealershipStory(e.target.value)}
              className="w-full px-3.5 py-2.5 rounded-xl border border-[#DCE1E6] text-sm leading-relaxed focus:outline-none focus:ring-2 focus:ring-[#0F6B4D]/25 focus:border-[#0F6B4D]"
            />
          </div>

          <label className="flex items-center gap-2.5 cursor-pointer select-none">
            <input
              type="checkbox"
              checked={drSpannerReady}
              onChange={(e) => setDrSpannerReady(e.target.checked)}
              className="w-4 h-4 rounded accent-[#0F6B4D]"
            />
            <span className="text-sm text-[#11161D]">
              Include complimentary Dr. Spanner post-sale handover badge
            </span>
          </label>

          <div className="flex items-center justify-end gap-2.5 pt-3 border-t border-[#E4E7EA]">
            <button
              type="button"
              onClick={onClose}
              className="h-10 px-4 rounded-xl text-sm font-medium text-[#55606E] hover:bg-[#F3F4F2] cursor-pointer"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={saving}
              className="h-10 px-5 rounded-xl bg-[#0F6B4D] hover:bg-[#0B543C] disabled:bg-[#95B5AA] text-white text-sm font-semibold transition-colors cursor-pointer"
            >
              {saving ? 'Saving...' : editingVehicle ? 'Save Changes' : 'Add Vehicle'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
