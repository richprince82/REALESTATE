export type HouseStatus = 'available' | 'booked';

export interface GeoPoint {
  lat: number;
  lng: number;
}

export interface CommissionerContact {
  name?: string;
  phone?: string;
  email?: string;
}

export interface House {
  id: string;
  title: string;
  description: string;
  price: number;
  address: string;
  geo?: GeoPoint;
  images?: string[];
  videos?: string[];
  bedrooms: number;
  bathrooms: number;
  sizeSqm: number;
  amenities?: string[];
  status: HouseStatus;
  commissionerContact?: CommissionerContact;
  isDemo?: boolean;
  createdAt?: string;
}

export type InquiryStatus = 'new' | 'contacted' | 'closed';

export interface Inquiry {
  id: string;
  name: string;
  email: string;
  message: string;
  houseId?: string | null;
  status: InquiryStatus;
  createdAt: string;
  isDemo?: boolean;
}

export interface Visit {
  id: string;
  houseId: string;
  timestamp: string;
  source: 'anonymous' | 'signed-in';
  isDemo?: boolean;
}

export interface ChatLog {
  id: string;
  question: string;
  answer: string;
  houseId?: string | null;
  timestamp: string;
}

export interface AppSettings {
  demoModeEnabled?: boolean;
  adminEmail?: string;
  commissionerContactInfo?: CommissionerContact;
}

export interface Neighborhood {
  name: string;
  count: number;
  avgPrice: number;
  minPrice: number;
  houses: House[];
}
