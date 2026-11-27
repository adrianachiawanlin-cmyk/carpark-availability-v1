export type CarParkCategory = 'Mall' | 'HDB' | 'URA' | 'Development';

export type VehicleLotType = 'C' | 'Y' | 'H';

export type AvailabilityStatus = 'available' | 'limited' | 'full';

export type SortOption = 'nearest' | 'lots_desc' | 'rate_asc' | 'name_asc';

export type ActiveView = 'directory' | 'traffic' | 'saved' | 'discussion' | 'api';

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

export interface DataGovRateInfo {
  _id: number;
  carpark: string;
  category: string;
  weekdays_rate_1: string;
  weekdays_rate_2: string;
  saturday_rate: string;
  sunday_publicholiday_rate: string;
}

export interface DirectionsStep {
  instruction: string;
  distanceMeters: number;
}

export interface DirectionsRoute {
  destinationId: string;
  originLabel: string;
  source: 'osrm' | 'direct';
  distanceKm: number;
  durationMinutes: number;
  coordinates: [number, number][];
  steps: DirectionsStep[];
}

export interface TrafficIncident {
  id: string;
  type: string;
  latitude: number;
  longitude: number;
  message: string;
}

export interface TrainAffectedSegment {
  line: string;
  direction: string;
  stations: string;
  freePublicBus: string;
  freeMrtShuttle: string;
}

export interface TrainAlertMessage {
  content: string;
  createdDate: string;
}

export interface TrainServiceAlertData {
  status: 1 | 2;
  affectedSegments: TrainAffectedSegment[];
  messages: TrainAlertMessage[];
}

export interface UserLocation {
  lat: number;
  lng: number;
  label: string;
}
