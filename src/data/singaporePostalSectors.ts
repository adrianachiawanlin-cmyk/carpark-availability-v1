import { PostalLookupResult, PostalSectorInfo, CarPark } from '../types/carpark';

/**
 * Singapore 6-digit postal code sectors (first 2 digits -> planning district & coordinates).
 * Covers sectors 01 through 82 across Central, East, North, North-East, and West Singapore.
 */
export const SINGAPORE_POSTAL_SECTORS: Record<string, PostalSectorInfo> = {
  '01': { sector: '01', districtCode: 'D01', areaName: 'Raffles Place / Marina Bay', region: 'Central', lat: 1.2834, lng: 103.8588 },
  '02': { sector: '02', districtCode: 'D01', areaName: 'Cecil / Marina South', region: 'Central', lat: 1.2789, lng: 103.8512 },
  '03': { sector: '03', districtCode: 'D01', areaName: 'Marina Centre / Suntec', region: 'Central', lat: 1.2935, lng: 103.8572 },
  '04': { sector: '04', districtCode: 'D01', areaName: 'Raffles Place / Boat Quay', region: 'Central', lat: 1.2848, lng: 103.8484 },
  '05': { sector: '05', districtCode: 'D01', areaName: 'Chinatown / Telok Ayer', region: 'Central', lat: 1.2825, lng: 103.8442 },
  '06': { sector: '06', districtCode: 'D01', areaName: 'Shenton Way / Robinson Rd', region: 'Central', lat: 1.2791, lng: 103.8491 },
  '07': { sector: '07', districtCode: 'D02', areaName: 'Tanjong Pagar / Anson', region: 'Central', lat: 1.2756, lng: 103.8439 },
  '08': { sector: '08', districtCode: 'D02', areaName: 'Outram / Everton Park', region: 'Central', lat: 1.2775, lng: 103.8389 },
  '09': { sector: '09', districtCode: 'D04', areaName: 'HarbourFront / Telok Blangah', region: 'Central', lat: 1.2644, lng: 103.8222 },
  '10': { sector: '10', districtCode: 'D04', areaName: 'Keppel / Mount Faber', region: 'Central', lat: 1.2715, lng: 103.8195 },
  '11': { sector: '11', districtCode: 'D05', areaName: 'Pasir Panjang / Kent Ridge', region: 'West', lat: 1.2789, lng: 103.7924 },
  '12': { sector: '12', districtCode: 'D05', areaName: 'Clementi / West Coast', region: 'West', lat: 1.3147, lng: 103.7652 },
  '13': { sector: '13', districtCode: 'D05', areaName: 'one-north / Buona Vista', region: 'Central', lat: 1.3005, lng: 103.7885 },
  '14': { sector: '14', districtCode: 'D03', areaName: 'Queenstown / Alexandra', region: 'Central', lat: 1.2945, lng: 103.8058 },
  '15': { sector: '15', districtCode: 'D03', areaName: 'Bukit Merah / Redhill', region: 'Central', lat: 1.2845, lng: 103.8172 },
  '16': { sector: '16', districtCode: 'D03', areaName: 'Tiong Bahru / Havelock', region: 'Central', lat: 1.2858, lng: 103.8322 },
  '17': { sector: '17', districtCode: 'D06', areaName: 'City Hall / High Street', region: 'Central', lat: 1.2909, lng: 103.8515 },
  '18': { sector: '18', districtCode: 'D07', areaName: 'Bugis / Bras Basah', region: 'Central', lat: 1.2994, lng: 103.8551 },
  '19': { sector: '19', districtCode: 'D07', areaName: 'Kampong Glam / Beach Rd', region: 'Central', lat: 1.3016, lng: 103.8602 },
  '20': { sector: '20', districtCode: 'D08', areaName: 'Little India / Jalan Besar', region: 'Central', lat: 1.3095, lng: 103.8552 },
  '21': { sector: '21', districtCode: 'D08', areaName: 'Farrer Park / Serangoon Rd', region: 'Central', lat: 1.3125, lng: 103.8535 },
  '22': { sector: '22', districtCode: 'D09', areaName: 'Cairnhill / Killiney', region: 'Central', lat: 1.3021, lng: 103.8398 },
  '23': { sector: '23', districtCode: 'D09', areaName: 'Orchard / Somerset', region: 'Central', lat: 1.3036, lng: 103.8322 },
  '24': { sector: '24', districtCode: 'D10', areaName: 'Tanglin / River Valley', region: 'Central', lat: 1.3034, lng: 103.8165 },
  '25': { sector: '25', districtCode: 'D10', areaName: 'Tanglin / Botanic Gardens', region: 'Central', lat: 1.3145, lng: 103.8172 },
  '26': { sector: '26', districtCode: 'D10', areaName: 'Bukit Timah / Sixth Ave', region: 'Central', lat: 1.3256, lng: 103.7975 },
  '27': { sector: '27', districtCode: 'D10', areaName: 'Holland Village / Commonwealth', region: 'Central', lat: 1.3106, lng: 103.7962 },
  '28': { sector: '28', districtCode: 'D11', areaName: 'Watten Estate / Bukit Timah', region: 'Central', lat: 1.3292, lng: 103.8112 },
  '29': { sector: '29', districtCode: 'D11', areaName: 'Newton / Dunearn', region: 'Central', lat: 1.3148, lng: 103.8382 },
  '30': { sector: '30', districtCode: 'D11', areaName: 'Novena / Thomson', region: 'Central', lat: 1.3204, lng: 103.8438 },
  '31': { sector: '31', districtCode: 'D12', areaName: 'Toa Payoh', region: 'Central', lat: 1.3342, lng: 103.8485 },
  '32': { sector: '32', districtCode: 'D12', areaName: 'Balestier / Whampoa', region: 'Central', lat: 1.3255, lng: 103.8528 },
  '33': { sector: '33', districtCode: 'D12', areaName: 'Kallang / Boon Keng', region: 'Central', lat: 1.3189, lng: 103.8645 },
  '34': { sector: '34', districtCode: 'D13', areaName: 'MacPherson / Potong Pasir', region: 'Central', lat: 1.3315, lng: 103.8732 },
  '35': { sector: '35', districtCode: 'D13', areaName: 'Bidadari / Bartley', region: 'Central', lat: 1.3392, lng: 103.8781 },
  '36': { sector: '36', districtCode: 'D13', areaName: 'MacPherson / Tai Seng', region: 'Central', lat: 1.3342, lng: 103.8878 },
  '37': { sector: '37', districtCode: 'D13', areaName: 'Aljunied / Mattar', region: 'Central', lat: 1.3258, lng: 103.8835 },
  '38': { sector: '38', districtCode: 'D14', areaName: 'Geylang / Lorong 1–42', region: 'Central', lat: 1.3136, lng: 103.8834 },
  '39': { sector: '39', districtCode: 'D14', areaName: 'Kallang / Stadium', region: 'Central', lat: 1.3075, lng: 103.8794 },
  '40': { sector: '40', districtCode: 'D14', areaName: 'Paya Lebar / Eunos', region: 'East', lat: 1.3178, lng: 103.8926 },
  '41': { sector: '41', districtCode: 'D14', areaName: 'Kembangan / Ubi', region: 'East', lat: 1.3218, lng: 103.9085 },
  '42': { sector: '42', districtCode: 'D15', areaName: 'Katong / Joo Chiat', region: 'East', lat: 1.3075, lng: 103.9045 },
  '43': { sector: '43', districtCode: 'D15', areaName: 'Tanjong Rhu / Meyer Rd', region: 'East', lat: 1.2988, lng: 103.8868 },
  '44': { sector: '44', districtCode: 'D15', areaName: 'Marine Parade / Parkway', region: 'East', lat: 1.3016, lng: 103.9054 },
  '45': { sector: '45', districtCode: 'D15', areaName: 'Siglap / East Coast', region: 'East', lat: 1.3125, lng: 103.9245 },
  '46': { sector: '46', districtCode: 'D16', areaName: 'Bedok / Chai Chee', region: 'East', lat: 1.3258, lng: 103.9301 },
  '47': { sector: '47', districtCode: 'D16', areaName: 'Bedok South / Tanah Merah', region: 'East', lat: 1.3204, lng: 103.9465 },
  '48': { sector: '48', districtCode: 'D16', areaName: 'Changi Business Park / Expo', region: 'East', lat: 1.3346, lng: 103.9634 },
  '49': { sector: '49', districtCode: 'D17', areaName: 'Loyang / Changi Village', region: 'East', lat: 1.3765, lng: 103.9785 },
  '50': { sector: '50', districtCode: 'D17', areaName: 'Changi / Flora', region: 'East', lat: 1.3568, lng: 103.9665 },
  '51': { sector: '51', districtCode: 'D18', areaName: 'Pasir Ris', region: 'East', lat: 1.3721, lng: 103.9474 },
  '52': { sector: '52', districtCode: 'D18', areaName: 'Tampines', region: 'East', lat: 1.3536, lng: 103.9445 },
  '53': { sector: '53', districtCode: 'D19', areaName: 'Hougang / Kovan', region: 'North-East', lat: 1.3635, lng: 103.8884 },
  '54': { sector: '54', districtCode: 'D19', areaName: 'Sengkang / Compassvale', region: 'North-East', lat: 1.3917, lng: 103.8952 },
  '55': { sector: '55', districtCode: 'D19', areaName: 'Serangoon / NEX', region: 'North-East', lat: 1.3508, lng: 103.8722 },
  '56': { sector: '56', districtCode: 'D20', areaName: 'Ang Mo Kio', region: 'North-East', lat: 1.3698, lng: 103.8465 },
  '57': { sector: '57', districtCode: 'D20', areaName: 'Bishan / Thomson', region: 'Central', lat: 1.3514, lng: 103.8485 },
  '58': { sector: '58', districtCode: 'D21', areaName: 'Upper Bukit Timah', region: 'West', lat: 1.3418, lng: 103.7765 },
  '59': { sector: '59', districtCode: 'D21', areaName: 'Clementi Park / Toh Tuck', region: 'West', lat: 1.3342, lng: 103.7658 },
  '60': { sector: '60', districtCode: 'D22', areaName: 'Jurong East', region: 'West', lat: 1.3332, lng: 103.7436 },
  '61': { sector: '61', districtCode: 'D22', areaName: 'Taman Jurong / Lakeside', region: 'West', lat: 1.3365, lng: 103.7205 },
  '62': { sector: '62', districtCode: 'D22', areaName: 'Jurong Industrial / Tuas', region: 'West', lat: 1.3215, lng: 103.6945 },
  '63': { sector: '63', districtCode: 'D22', areaName: 'Tuas / Jurong West', region: 'West', lat: 1.3345, lng: 103.6485 },
  '64': { sector: '64', districtCode: 'D22', areaName: 'Boon Lay / Jurong West', region: 'West', lat: 1.3404, lng: 103.7058 },
  '65': { sector: '65', districtCode: 'D23', areaName: 'Bukit Batok', region: 'West', lat: 1.3496, lng: 103.7495 },
  '66': { sector: '66', districtCode: 'D23', areaName: 'Hillview / Dairy Farm', region: 'West', lat: 1.3625, lng: 103.7675 },
  '67': { sector: '67', districtCode: 'D23', areaName: 'Bukit Panjang', region: 'West', lat: 1.3792, lng: 103.7632 },
  '68': { sector: '68', districtCode: 'D23', areaName: 'Choa Chu Kang', region: 'West', lat: 1.3853, lng: 103.7443 },
  '72': { sector: '72', districtCode: 'D25', areaName: 'Kranji / Woodlands', region: 'North', lat: 1.4255, lng: 103.7615 },
  '73': { sector: '73', districtCode: 'D25', areaName: 'Woodlands Central / Admiralty', region: 'North', lat: 1.4362, lng: 103.7865 },
  '75': { sector: '75', districtCode: 'D27', areaName: 'Sembawang', region: 'North', lat: 1.4488, lng: 103.8195 },
  '76': { sector: '76', districtCode: 'D27', areaName: 'Yishun', region: 'North', lat: 1.4294, lng: 103.8358 },
  '79': { sector: '79', districtCode: 'D28', areaName: 'Seletar / Fernvale', region: 'North-East', lat: 1.3945, lng: 103.8758 },
  '80': { sector: '80', districtCode: 'D28', areaName: 'Yio Chu Kang / Seletar', region: 'North-East', lat: 1.3822, lng: 103.8542 },
  '81': { sector: '81', districtCode: 'D17', areaName: 'Changi Airport / Jewel', region: 'East', lat: 1.3602, lng: 103.9898 },
  '82': { sector: '82', districtCode: 'D19', areaName: 'Punggol', region: 'North-East', lat: 1.4048, lng: 103.9022 },
};

export const QUICK_POSTAL_PRESETS = [
  { postalCode: '238801', label: 'Orchard' },
  { postalCode: '018956', label: 'Marina Bay' },
  { postalCode: '529510', label: 'Tampines' },
  { postalCode: '608549', label: 'Jurong East' },
  { postalCode: '310177', label: 'Toa Payoh' },
  { postalCode: '819666', label: 'Changi Jewel' },
];

export function isValidSingaporePostalCode(input: string): boolean {
  const cleaned = input.trim();
  if (!/^\d{6}$/.test(cleaned)) return false;
  const sector = cleaned.slice(0, 2);
  return Boolean(SINGAPORE_POSTAL_SECTORS[sector]);
}

export function resolvePostalCode(
  input: string,
  carParks: CarPark[]
): PostalLookupResult | null {
  const cleaned = input.trim();
  if (!/^\d{6}$/.test(cleaned)) return null;

  const sector = cleaned.slice(0, 2);
  const sectorInfo = SINGAPORE_POSTAL_SECTORS[sector];
  if (!sectorInfo) return null;

  const exactMatch = carParks.find((cp) => cp.postalCode === cleaned);

  return {
    postalCode: cleaned,
    sectorInfo,
    exactMatchCarParkId: exactMatch ? exactMatch.id : null,
    lat: exactMatch ? exactMatch.lat : sectorInfo.lat,
    lng: exactMatch ? exactMatch.lng : sectorInfo.lng,
  };
}

export function calculateHaversineKm(
  lat1: number,
  lng1: number,
  lat2: number,
  lng2: number
): number {
  const R = 6371;
  const dLat = ((lat2 - lat1) * Math.PI) / 180;
  const dLng = ((lng2 - lng1) * Math.PI) / 180;
  const a =
    Math.sin(dLat / 2) * Math.sin(dLat / 2) +
    Math.cos((lat1 * Math.PI) / 180) *
      Math.cos((lat2 * Math.PI) / 180) *
      Math.sin(dLng / 2) *
      Math.sin(dLng / 2);
  const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
  return Math.round(R * c * 100) / 100;
}
