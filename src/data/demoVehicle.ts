import type { Vehicle } from '../types';

export const SEED_VEHICLE_ID = 'vw-polo-10-tsi-comfortline-2021';

export const DEMO_HERO_IMAGE = '/src/assets/images/vw_polo_comfortline_hero_1798663077371.jpg';
export const DEMO_INTERIOR_IMAGE = '/src/assets/images/polo_interior_cockpit_1798663078890.jpg';
export const SHOWROOM_IMAGE = '/src/assets/images/cape_heritage_showroom_dusk_1798663076388.jpg';

export const SEED_VEHICLE: Omit<Vehicle, 'createdAt' | 'updatedAt'> = {
  id: SEED_VEHICLE_ID,
  dealershipName: 'Cape Heritage Motors',
  dealershipStory:
    'Founded in Claremont, Cape Town in 1998, Cape Heritage Motors is a family-run independent showroom built on honest paperwork and hand-picked Western Cape vehicles. Every car undergoes a 110-point workshop inspection, full eNATIS verification, and leaves our floor with transparent service records and complimentary Dr. Spanner post-sale care reminders—because buying a car should feel reassuring long after you drive off.',
  dealershipWhatsApp: '+27 21 555 0192',
  make: 'VW',
  model: 'Polo 1.0 TSI Comfortline DSG',
  year: 2021,
  price: 269900,
  mileage: 54000,
  transmission: 'DSG Automatic',
  fuelType: 'Petrol',
  codeStatus: 'Code 2 - Clean / Accident-Free',
  previousOwners: 1,
  serviceHistory: 'Full Franchise Service History (VW Agents)',
  licenceDiscValidUntil: '2027-08-31',
  imageUrl: DEMO_HERO_IMAGE,
  interiorImageUrl: DEMO_INTERIOR_IMAGE,
  status: 'Available',
  drSpannerReady: true,
};
