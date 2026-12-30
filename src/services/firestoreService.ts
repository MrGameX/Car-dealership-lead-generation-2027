import {
  collection,
  deleteDoc,
  doc,
  getDoc,
  getDocs,
  limit,
  query,
  serverTimestamp,
  setDoc,
  updateDoc,
  where,
} from 'firebase/firestore';
import { db, handleFirestoreError, OperationType } from '../lib/firebase';
import { SEED_VEHICLE, SEED_VEHICLE_ID } from '../data/demoVehicle';
import type { FinanceSnapshot, Lead, LeadStatus, Vehicle, VehicleStatus } from '../types';
import { clampText, ID_PATTERN, isValidSafeImageUrl, sanitizePhoneInput } from '../utils/validation';

function sanitizeVehiclePayload(
  id: string,
  input: Omit<Vehicle, 'id' | 'createdAt' | 'updatedAt'>
): Record<string, unknown> {
  const safeId = id.trim();
  if (!ID_PATTERN.test(safeId) || safeId.length > 128) {
    throw new Error('Vehicle ID may only contain letters, numbers, underscores, and hyphens.');
  }
  const safeImageUrl = input.imageUrl.trim();
  if (!isValidSafeImageUrl(safeImageUrl)) {
    throw new Error('Image URL must start with https://, http://, or /src/assets/.');
  }
  const safeInterior = (input.interiorImageUrl || '').trim();
  if (safeInterior && !isValidSafeImageUrl(safeInterior)) {
    throw new Error('Interior image URL must start with https://, http://, or /src/assets/.');
  }
  const safePhone = sanitizePhoneInput(input.dealershipWhatsApp);
  if (safePhone.length < 7) {
    throw new Error('Please enter a valid dealership WhatsApp number.');
  }

  const base: Record<string, unknown> = {
    id: safeId,
    dealershipName: clampText(input.dealershipName, 100),
    dealershipStory: clampText(input.dealershipStory, 2000),
    dealershipWhatsApp: safePhone,
    make: clampText(input.make, 60),
    model: clampText(input.model, 120),
    year: Math.min(2030, Math.max(1980, Math.round(Number(input.year) || 2021))),
    price: Math.min(50000000, Math.max(1000, Number(input.price) || 0)),
    mileage: Math.min(2000000, Math.max(0, Number(input.mileage) || 0)),
    transmission: clampText(input.transmission, 40),
    fuelType: clampText(input.fuelType, 30),
    codeStatus: clampText(input.codeStatus, 120),
    previousOwners: Math.min(20, Math.max(0, Math.round(Number(input.previousOwners) || 0))),
    serviceHistory: clampText(input.serviceHistory, 200),
    licenceDiscValidUntil: clampText(input.licenceDiscValidUntil, 40),
    imageUrl: safeImageUrl,
    status: input.status,
    drSpannerReady: Boolean(input.drSpannerReady),
  };

  if (safeInterior) {
    base.interiorImageUrl = safeInterior;
  }
  if (input.drSpannerExportedAt) {
    base.drSpannerExportedAt = clampText(input.drSpannerExportedAt, 40);
  }
  return base;
}

export async function fetchVehicles(): Promise<Vehicle[]> {
  const path = 'vehicles';
  try {
    const q = query(
      collection(db, path),
      where('status', 'in', ['Available', 'Reserved', 'Sold']),
      limit(50)
    );
    const snap = await getDocs(q);
    return snap.docs.map((d) => d.data() as Vehicle);
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, path);
  }
}

export async function fetchVehicleById(vehicleId: string): Promise<Vehicle | null> {
  const safeId = vehicleId.trim();
  if (!ID_PATTERN.test(safeId) || safeId.length > 128) return null;
  const path = `vehicles/${safeId}`;
  try {
    const snap = await getDoc(doc(db, 'vehicles', safeId));
    return snap.exists() ? (snap.data() as Vehicle) : null;
  } catch (error) {
    handleFirestoreError(error, OperationType.GET, path);
  }
}

export async function createVehicle(
  id: string,
  input: Omit<Vehicle, 'id' | 'createdAt' | 'updatedAt'>
): Promise<void> {
  const payload = sanitizeVehiclePayload(id, input);
  const path = `vehicles/${payload.id as string}`;
  try {
    await setDoc(doc(db, 'vehicles', payload.id as string), {
      ...payload,
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, path);
  }
}

export async function updateVehicle(
  vehicle: Vehicle,
  updates: Partial<Omit<Vehicle, 'id' | 'createdAt' | 'updatedAt'>>
): Promise<void> {
  const merged: Omit<Vehicle, 'id' | 'createdAt' | 'updatedAt'> = {
    dealershipName: updates.dealershipName ?? vehicle.dealershipName,
    dealershipStory: updates.dealershipStory ?? vehicle.dealershipStory,
    dealershipWhatsApp: updates.dealershipWhatsApp ?? vehicle.dealershipWhatsApp,
    make: updates.make ?? vehicle.make,
    model: updates.model ?? vehicle.model,
    year: updates.year ?? vehicle.year,
    price: updates.price ?? vehicle.price,
    mileage: updates.mileage ?? vehicle.mileage,
    transmission: updates.transmission ?? vehicle.transmission,
    fuelType: updates.fuelType ?? vehicle.fuelType,
    codeStatus: updates.codeStatus ?? vehicle.codeStatus,
    previousOwners: updates.previousOwners ?? vehicle.previousOwners,
    serviceHistory: updates.serviceHistory ?? vehicle.serviceHistory,
    licenceDiscValidUntil: updates.licenceDiscValidUntil ?? vehicle.licenceDiscValidUntil,
    imageUrl: updates.imageUrl ?? vehicle.imageUrl,
    interiorImageUrl: updates.interiorImageUrl ?? vehicle.interiorImageUrl,
    status: updates.status ?? vehicle.status,
    drSpannerReady: updates.drSpannerReady ?? vehicle.drSpannerReady,
    drSpannerExportedAt: updates.drSpannerExportedAt ?? vehicle.drSpannerExportedAt,
  };
  const payload = sanitizeVehiclePayload(vehicle.id, merged);
  delete payload.id;
  const path = `vehicles/${vehicle.id}`;
  try {
    await updateDoc(doc(db, 'vehicles', vehicle.id), {
      ...payload,
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

export async function updateVehicleStatus(
  vehicle: Vehicle,
  status: VehicleStatus
): Promise<void> {
  await updateVehicle(vehicle, { status });
}

export async function recordDrSpannerExport(
  vehicle: Vehicle,
  exportedAtIso: string
): Promise<void> {
  await updateVehicle(vehicle, { drSpannerExportedAt: exportedAtIso });
}

export async function deleteVehicle(vehicleId: string): Promise<void> {
  const path = `vehicles/${vehicleId}`;
  try {
    await deleteDoc(doc(db, 'vehicles', vehicleId));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, path);
  }
}

export async function seedSampleVehicleIfNeeded(): Promise<Vehicle> {
  const existing = await fetchVehicleById(SEED_VEHICLE_ID);
  if (existing) return existing;
  await createVehicle(SEED_VEHICLE_ID, {
    dealershipName: SEED_VEHICLE.dealershipName,
    dealershipStory: SEED_VEHICLE.dealershipStory,
    dealershipWhatsApp: SEED_VEHICLE.dealershipWhatsApp,
    make: SEED_VEHICLE.make,
    model: SEED_VEHICLE.model,
    year: SEED_VEHICLE.year,
    price: SEED_VEHICLE.price,
    mileage: SEED_VEHICLE.mileage,
    transmission: SEED_VEHICLE.transmission,
    fuelType: SEED_VEHICLE.fuelType,
    codeStatus: SEED_VEHICLE.codeStatus,
    previousOwners: SEED_VEHICLE.previousOwners,
    serviceHistory: SEED_VEHICLE.serviceHistory,
    licenceDiscValidUntil: SEED_VEHICLE.licenceDiscValidUntil,
    imageUrl: SEED_VEHICLE.imageUrl,
    interiorImageUrl: SEED_VEHICLE.interiorImageUrl,
    status: SEED_VEHICLE.status,
    drSpannerReady: SEED_VEHICLE.drSpannerReady,
  });
  return {
    ...SEED_VEHICLE,
    createdAt: new Date().toISOString(),
    updatedAt: new Date().toISOString(),
  };
}

export async function submitLead(input: {
  vehicleId: string;
  vehicleSummary: string;
  buyerName: string;
  whatsappNumber: string;
  preferredContactTime: string;
  financeSnapshot: FinanceSnapshot;
}): Promise<string> {
  const leadId = `lead_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`;
  const path = `leads/${leadId}`;
  const cleanPhone = sanitizePhoneInput(input.whatsappNumber);

  const payload = {
    id: leadId,
    vehicleId: clampText(input.vehicleId, 128),
    vehicleSummary: clampText(input.vehicleSummary, 160),
    buyerName: clampText(input.buyerName, 100),
    whatsappNumber: cleanPhone,
    preferredContactTime: clampText(input.preferredContactTime, 80),
    financeSnapshot: {
      deposit: Math.max(0, Math.round(input.financeSnapshot.deposit)),
      tradeIn: Math.max(0, Math.round(input.financeSnapshot.tradeIn)),
      termMonths: input.financeSnapshot.termMonths,
      interestRate: Number(input.financeSnapshot.interestRate.toFixed(2)),
      estimatedMonthly: Math.max(0, Math.round(input.financeSnapshot.estimatedMonthly)),
    },
    status: 'New' as const,
    createdAt: serverTimestamp(),
    updatedAt: serverTimestamp(),
  };

  try {
    await setDoc(doc(db, 'leads', leadId), payload);
    return leadId;
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, path);
  }
}

export async function fetchLeads(): Promise<Lead[]> {
  const path = 'leads';
  try {
    const q = query(
      collection(db, path),
      where('status', 'in', ['New', 'Contacted']),
      limit(100)
    );
    const snap = await getDocs(q);
    const list = snap.docs.map((d) => d.data() as Lead);
    return list.sort((a, b) => {
      const aTime =
        a.createdAt && typeof a.createdAt === 'object' && 'toMillis' in a.createdAt
          ? (a.createdAt as { toMillis: () => number }).toMillis()
          : 0;
      const bTime =
        b.createdAt && typeof b.createdAt === 'object' && 'toMillis' in b.createdAt
          ? (b.createdAt as { toMillis: () => number }).toMillis()
          : 0;
      return bTime - aTime;
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, path);
  }
}

export async function updateLeadStatus(leadId: string, status: LeadStatus): Promise<void> {
  const path = `leads/${leadId}`;
  try {
    await updateDoc(doc(db, 'leads', leadId), {
      status,
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}
