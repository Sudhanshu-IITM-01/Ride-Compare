export interface CityPlaceDefaults {
  pickupPlaceholder: string;
  dropPlaceholder: string;
  places: string[];
}

export const CITY_PLACES: Record<string, CityPlaceDefaults> = {
  hyderabad: {
    pickupPlaceholder: 'e.g. HITEC City Metro',
    dropPlaceholder: 'e.g. Banjara Hills Road No 12',
    places: [
      'Karimnagar Bus Stand',
      'Karkhana',
      'Karmanghat',
      'Karwan',
      'Khairatabad',
      'Kukatpally',
      'KPHB Colony',
      'Kondapur',
      'Koti',
      'Kachiguda Station',
      'HITEC City',
      'Gachibowli',
      'Madhapur',
      'Banjara Hills',
      'Jubilee Hills',
      'Begumpet',
      'Ameerpet Metro',
      'Secunderabad Station',
      'Charminar',
      'Nampally',
      'LB Nagar',
      'Miyapur Metro',
      'Uppal',
      'Financial District',
      'Shamshabad Airport (RGIA)',
    ],
  },
  bengaluru: {
    pickupPlaceholder: 'e.g. Indiranagar Metro Station',
    dropPlaceholder: 'e.g. Koramangala 4th Block',
    places: [
      'Indiranagar Metro Station',
      'Koramangala 4th Block',
      'Koramangala 6th Block',
      'MG Road Metro',
      'Whitefield ITPL',
      'Electronic City Phase 1',
      'HSR Layout Sector 2',
      'Jayanagar 4th Block',
      'JP Nagar',
      'Hebbal Flyover',
      'Marathahalli Bridge',
      'Bellandur EcoSpace',
      'Silk Board Junction',
      'Majestic Bus Stand',
      'Yeshwanthpur Station',
      'Malleshwaram',
      'Rajajinagar',
      'Banashankari',
      'BTM Layout',
      'Yelahanka',
      'Kengeri',
      'KR Puram Station',
      'Kempegowda Airport (BLR)',
    ],
  },
  mumbai: {
    pickupPlaceholder: 'e.g. Bandra West',
    dropPlaceholder: 'e.g. BKC Jio World Drive',
    places: [
      'Bandra West',
      'Bandra Kurla Complex (BKC)',
      'Andheri West',
      'Andheri East',
      'Powai Hiranandani',
      'Lower Parel',
      'Dadar TT Circle',
      'Colaba Causeway',
      'Nariman Point',
      'Churchgate Station',
      'Chhatrapati Shivaji Terminus (CSMT)',
      'Worli Sea Face',
      'Juhu Beach',
      'Goregaon East',
      'Malad Mindspace',
      'Kandivali West',
      'Borivali Station',
      'Chembur',
      'Ghatkopar Metro',
      'Thane West',
      'Vashi Sector 17',
      'Mumbai Airport T2 (BOM)',
    ],
  },
  'delhi-ncr': {
    pickupPlaceholder: 'e.g. Connaught Place',
    dropPlaceholder: 'e.g. Gurugram Cyber City',
    places: [
      'Connaught Place',
      'Karol Bagh',
      'Khan Market',
      'Hauz Khas Village',
      'Saket Select Citywalk',
      'Nehru Place',
      'Lajpat Nagar',
      'Chandni Chowk',
      'New Delhi Railway Station',
      'Rajiv Chowk Metro',
      'Dwarka Sector 21',
      'Janakpuri West',
      'Rohini Sector 7',
      'Vasant Kunj',
      'Greater Kailash 1',
      'Gurugram Cyber City',
      'MG Road Gurugram',
      'Sohna Road Gurugram',
      'Noida Sector 18',
      'Noida Sector 62',
      'Indirapuram Ghaziabad',
      'IGI Airport Terminal 3 (DEL)',
    ],
  },
  chennai: {
    pickupPlaceholder: 'e.g. T Nagar Panagal Park',
    dropPlaceholder: 'e.g. Velachery Phoenix Mall',
    places: [
      'T Nagar',
      'Velachery',
      'Adyar',
      'Anna Nagar',
      'Guindy Industrial Estate',
      'Nungambakkam',
      'Mylapore',
      'Alwarpet',
      'Besant Nagar',
      'Thiruvanmiyur',
      'OMR Thoraipakkam',
      'OMR Sholinganallur',
      'Perungudi',
      'Tambaram Station',
      'Porur',
      'Vadapalani',
      'Egmore Station',
      'Chennai Central Station',
      'Royapettah',
      'Chennai Airport (MAA)',
    ],
  },
  pune: {
    pickupPlaceholder: 'e.g. Koregaon Park',
    dropPlaceholder: 'e.g. Hinjewadi Phase 2',
    places: [
      'Koregaon Park',
      'Hinjewadi Phase 1',
      'Hinjewadi Phase 2',
      'Viman Nagar',
      'Kalyani Nagar',
      'Baner High Street',
      'Balewadi',
      'Wakad',
      'Kothrud',
      'Shivajinagar',
      'Deccan Gymkhana',
      'FC Road',
      'MG Road Camp',
      'Magarpatta City',
      'Kharadi EON IT Park',
      'Hadapsar',
      'Aundh',
      'Pimpri Chinchwad',
      'Pune Junction Station',
      'Pune Airport (PNQ)',
    ],
  },
  kolkata: {
    pickupPlaceholder: 'e.g. Park Street Metro',
    dropPlaceholder: 'e.g. Salt Lake Sector V',
    places: [
      'Park Street',
      'Salt Lake Sector V',
      'Salt Lake City Centre',
      'New Town Action Area 1',
      'Esplanade',
      'Howrah Junction',
      'Sealdah Station',
      'Ballygunge',
      'Gariahat',
      'Kalighat',
      'Tollygunge',
      'Jadavpur',
      'Behala',
      'Dum Dum Metro',
      'Rajarhat',
      'Alipore',
      'Camac Street',
      'Ruby Crossing',
      'Science City',
      'Netaji Subhas Airport (CCU)',
    ],
  },
};

/**
 * Suggests places for the selected city matching `query`.
 * Prefix matches (`startsWith`) appear before word-start or substring matches.
 */
export function getPlaceSuggestions(
  cityId: string,
  query: string,
  excludePlace?: string,
  limit = 6
): string[] {
  const cityEntry = CITY_PLACES[cityId] ?? CITY_PLACES.bengaluru;
  const cleanQuery = query.trim().toLowerCase();
  const excluded = excludePlace?.trim().toLowerCase() ?? '';

  const candidates = cityEntry.places.filter(
    (place) => place.toLowerCase() !== excluded
  );

  if (!cleanQuery) {
    return candidates.slice(0, limit);
  }

  const startsWithMatches: string[] = [];
  const wordStartsWithMatches: string[] = [];
  const containsMatches: string[] = [];

  for (const place of candidates) {
    const lower = place.toLowerCase();
    if (lower.startsWith(cleanQuery)) {
      startsWithMatches.push(place);
    } else if (
      lower
        .split(/[\s()-]+/)
        .some((word) => word.startsWith(cleanQuery))
    ) {
      wordStartsWithMatches.push(place);
    } else if (lower.includes(cleanQuery)) {
      containsMatches.push(place);
    }
  }

  return [...startsWithMatches, ...wordStartsWithMatches, ...containsMatches].slice(
    0,
    limit
  );
}
