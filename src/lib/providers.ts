export type VehicleType = 'bike' | 'auto' | 'car';

export type VehicleFilter = 'all' | VehicleType;

export interface ProviderBookingTarget {
  url: string;
  deepLink?: string;
}

export const PROVIDER_BOOKING_LINKS: Record<string, ProviderBookingTarget> = {
  Uber: {
    url: 'https://m.uber.com/ul/',
    deepLink: 'https://m.uber.com/ul/',
  },
  Ola: {
    url: 'https://www.olacabs.com',
    deepLink: 'olacabs://app',
  },
  Rapido: {
    url: 'https://rapido.bike',
  },
  'Namma Yatri': {
    url: 'https://nammayatri.in',
  },
  inDrive: {
    url: 'https://indrive.com',
  },
  BluSmart: {
    url: 'https://blusmart.com',
  },
};

export interface ProviderConfig {
  id: string;
  name: string;
  brand: string;
  vehicle: VehicleType;
  color: string;
  baseFare: number;
  perKmRate: number;
  perMinRate: number;
  surgeRange: [number, number];
  etaBaseMin: number;
  etaSpanMin: number;
}

export interface CityOption {
  id: string;
  code: string;
  name: string;
  factor: number;
  coords: string;
}

export const CITIES: CityOption[] = [
  { id: 'mumbai', code: 'MUM', name: 'Mumbai', factor: 1.15, coords: '19.0760° N · 72.8777° E' },
  { id: 'delhi-ncr', code: 'DEL', name: 'Delhi NCR', factor: 1.05, coords: '28.6139° N · 77.2090° E' },
  { id: 'bengaluru', code: 'BLR', name: 'Bengaluru', factor: 1.10, coords: '12.9716° N · 77.5946° E' },
  { id: 'hyderabad', code: 'HYD', name: 'Hyderabad', factor: 1.00, coords: '17.3850° N · 78.4867° E' },
  { id: 'chennai', code: 'CHE', name: 'Chennai', factor: 0.95, coords: '13.0827° N · 80.2707° E' },
  { id: 'pune', code: 'PUN', name: 'Pune', factor: 0.95, coords: '18.5204° N · 73.8567° E' },
  { id: 'kolkata', code: 'KOL', name: 'Kolkata', factor: 0.90, coords: '22.5726° N · 88.3639° E' },
];

export const PROVIDERS: ProviderConfig[] = [
  {
    id: 'uber-go',
    name: 'Uber Go',
    brand: 'Uber',
    vehicle: 'car',
    color: '#276EF1',
    baseFare: 45,
    perKmRate: 12,
    perMinRate: 1.5,
    surgeRange: [1, 1.55],
    etaBaseMin: 3,
    etaSpanMin: 6,
  },
  {
    id: 'uber-premier',
    name: 'Uber Premier',
    brand: 'Uber',
    vehicle: 'car',
    color: '#4F46E5',
    baseFare: 70,
    perKmRate: 15,
    perMinRate: 1.8,
    surgeRange: [1, 1.4],
    etaBaseMin: 4,
    etaSpanMin: 7,
  },
  {
    id: 'ola-mini',
    name: 'Ola Mini',
    brand: 'Ola',
    vehicle: 'car',
    color: '#84CC16',
    baseFare: 40,
    perKmRate: 11,
    perMinRate: 1.3,
    surgeRange: [1, 1.6],
    etaBaseMin: 3,
    etaSpanMin: 7,
  },
  {
    id: 'ola-auto',
    name: 'Ola Auto',
    brand: 'Ola',
    vehicle: 'auto',
    color: '#65A30D',
    baseFare: 25,
    perKmRate: 9,
    perMinRate: 1.0,
    surgeRange: [1, 1.35],
    etaBaseMin: 2,
    etaSpanMin: 5,
  },
  {
    id: 'rapido-bike',
    name: 'Rapido Bike',
    brand: 'Rapido',
    vehicle: 'bike',
    color: '#FACC15',
    baseFare: 15,
    perKmRate: 6,
    perMinRate: 0.5,
    surgeRange: [1, 1.25],
    etaBaseMin: 1,
    etaSpanMin: 4,
  },
  {
    id: 'rapido-auto',
    name: 'Rapido Auto',
    brand: 'Rapido',
    vehicle: 'auto',
    color: '#EAB308',
    baseFare: 22,
    perKmRate: 8.5,
    perMinRate: 0.9,
    surgeRange: [1, 1.2],
    etaBaseMin: 2,
    etaSpanMin: 5,
  },
  {
    id: 'namma-yatri-auto',
    name: 'Namma Yatri Auto',
    brand: 'Namma Yatri',
    vehicle: 'auto',
    color: '#F97316',
    baseFare: 20,
    perKmRate: 8,
    perMinRate: 0.8,
    surgeRange: [1, 1],
    etaBaseMin: 2,
    etaSpanMin: 6,
  },
  {
    id: 'indrive-car',
    name: 'inDrive Car',
    brand: 'inDrive',
    vehicle: 'car',
    color: '#22C55E',
    baseFare: 30,
    perKmRate: 9,
    perMinRate: 1.0,
    surgeRange: [0.85, 1.2],
    etaBaseMin: 3,
    etaSpanMin: 8,
  },
  {
    id: 'blusmart-ev',
    name: 'BluSmart EV',
    brand: 'BluSmart',
    vehicle: 'car',
    color: '#06B6D4',
    baseFare: 60,
    perKmRate: 14,
    perMinRate: 1.6,
    surgeRange: [1, 1],
    etaBaseMin: 4,
    etaSpanMin: 6,
  },
];
