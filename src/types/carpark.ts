export type CarParkCategory = 'Mall' | 'HDB' | 'URA' | 'Development';

export type VehicleLotType = 'C' | 'Y' | 'H';

export type AvailabilityStatus = 'available' | 'limited' | 'full';

export type SortOption = 'nearest' | 'lots_desc' | 'rate_asc' | 'name_asc';

export type ActiveView = 'directory' | 'saved' | 'api';

export interface LotBreakdown {
  available: number;
  total: number;
}

export interface CarParkLots {
  C: LotBreakdown; // Car lots
  Y?: LotBreakdown; // Motorcycle lots
  H?: LotBreakdown; // Heavy vehicle lots
}

export interface ParkingRates {
  weekdayDay: string;
  weekdayEvening: string;
  weekendPublicHoliday: string;
  hourlyEstimateSgd: number;
  gracePeriodMinutes: number;
}

export interface CarPark {
  id: string;
  code: string; // Official LTA/HDB/URA/Mall identifier (e.g. TP25, TGM2, ION)
  name: string;
  category: CarParkCategory;
  agencySource: 'LTA' | 'HDB' | 'URA' | 'Private';
  address: string;
  postalCode: string;
  district: string;
  planningArea: string;
  lat: number;
  lng: number;
  lots: CarParkLots;
  rates: ParkingRates;
  carParkType: 'Multi-Storey' | 'Basement' | 'Surface' | 'Mechanised';
  parkingSystem: 'Electronic EPS' | 'Coupon / Parking.sg' | 'Gantry / IU';
  heightLimitMeters: number | null;
  evChargers: number;
  nightParking: boolean;
  lastUpdated: string;
}

export interface CarParkWithDistance extends CarPark {
  distanceKm: number | null;
}

export interface PostalSectorInfo {
  sector: string;
  districtCode: string;
  areaName: string;
  region: 'Central' | 'East' | 'North' | 'North-East' | 'West';
  lat: number;
  lng: number;
}

export interface PostalLookupResult {
  postalCode: string;
  sectorInfo: PostalSectorInfo;
  exactMatchCarParkId: string | null;
  lat: number;
  lng: number;
}

export interface CarParkDataProvider {
  providerName: string;
  fetchAllCarParks(): Promise<CarPark[]>;
  fetchAvailabilityByPostalCode(postalCode: string): Promise<CarParkWithDistance[]>;
}
