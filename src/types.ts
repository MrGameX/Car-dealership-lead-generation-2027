export type VehicleStatus = 'Available' | 'Reserved' | 'Sold';
export type LeadStatus = 'New' | 'Contacted';

export interface Vehicle {
  id: string;
  dealershipName: string;
  dealershipStory: string;
  dealershipWhatsApp: string;
  make: string;
  model: string;
  year: number;
  price: number;
  mileage: number;
  transmission: string;
  fuelType: string;
  codeStatus: string;
  previousOwners: number;
  serviceHistory: string;
  licenceDiscValidUntil: string;
  imageUrl: string;
  interiorImageUrl?: string;
  status: VehicleStatus;
  drSpannerReady: boolean;
  drSpannerExportedAt?: string;
  createdAt?: unknown;
  updatedAt?: unknown;
}

export interface FinanceSnapshot {
  deposit: number;
  tradeIn: number;
  termMonths: 48 | 60 | 72;
  interestRate: number;
  estimatedMonthly: number;
}

export interface Lead {
  id: string;
  vehicleId: string;
  vehicleSummary: string;
  buyerName: string;
  whatsappNumber: string;
  preferredContactTime: string;
  financeSnapshot: FinanceSnapshot;
  status: LeadStatus;
  createdAt?: unknown;
  updatedAt?: unknown;
}

export interface DrSpannerScheduleItem {
  type: string;
  dueDate: string;
  dueOdometerKm: number | null;
  channel: string;
  note: string;
}

export interface DrSpannerExportPayload {
  event: string;
  exportedAt: string;
  exportedBy?: string;
  sourcePlatform: string;
  dealership: { name: string };
  vehicle: {
    externalId: string;
    year: number;
    make: string;
    model: string;
    odometerAtSaleKm: number;
    transmission: string;
    fuelType: string;
    codeStatus: string;
    serviceHistory: string;
    licenceDiscValidUntil: string;
    salePriceZar: number;
  };
  maintenanceSchedule: DrSpannerScheduleItem[];
}
