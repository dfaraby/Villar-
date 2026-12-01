export type Role = 'OWNER' | 'GUEST';

export interface User {
  id: string;
  name: string;
  email: string;
  phone: string;
  role: Role;
  avatar?: string;
  notes?: string;
  createdAt: string;
  passwordUpdatedAt?: string;
  hasPassword?: boolean;
}

export type PropertyStatus = 'Active' | 'Draft' | 'Inactive';

export interface Property {
  id: string;
  name: string;
  slug: string;
  description: string;
  location: string; // e.g. "Puncak, Bogor", "Sentul, Bogor"
  address: string;
  latitude: number;
  longitude: number;
  facilities: string[];
  rules: string[];
  images: string[];
  status: PropertyStatus;
  featured?: boolean;
  rating: number;
  reviewCount: number;
}

export type UnitStatus = 'Available' | 'Occupied' | 'Maintenance' | 'Inactive';

export interface Unit {
  id: string;
  propertyId: string;
  propertyName: string;
  propertyLocation: string;
  name: string;
  unitNumber: string;
  description: string;
  price: number; // Stored as integer IDR, e.g. 1250000
  capacity: number;
  bedrooms: number;
  bathrooms: number;
  amenities: string[];
  images: string[];
  status: UnitStatus;
}

export type BookingStatus =
  | 'Pending'
  | 'Confirmed'
  | 'CheckedIn'
  | 'CheckedOut'
  | 'Cancelled'
  | 'Rejected';

export type PaymentStatus =
  | 'Pending'
  | 'Waiting Payment'
  | 'Waiting Verification'
  | 'Paid'
  | 'Failed'
  | 'Rejected'
  | 'Expired'
  | 'Refunded';

export interface Booking {
  id: string; // e.g. "VL-2026-000123"
  guestId: string;
  guestName: string;
  guestEmail: string;
  guestPhone: string;
  propertyId: string;
  propertyName: string;
  unitId: string;
  unitName: string;
  checkIn: string; // YYYY-MM-DD
  checkOut: string; // YYYY-MM-DD
  numberOfGuests: number;
  pricePerNight: number;
  totalNights: number;
  subtotal: number;
  discount: number;
  additionalFee: number;
  totalPrice: number;
  bookingStatus: BookingStatus;
  paymentStatus: PaymentStatus;
  paymentMethod?: string;
  notes?: string;
  reviewed?: boolean;
  createdAt: string;
  updatedAt: string;
}

export interface Review {
  id: string;
  propertyId: string;
  propertyName: string;
  unitId?: string;
  unitName?: string;
  guestId: string;
  guestName: string;
  guestAvatar?: string;
  rating: number; // 1 to 5
  comment: string;
  stayDate?: string;
  verifiedStay?: boolean;
  bookingId?: string;
  createdAt: string;
}

export interface Payment {
  id: string;
  bookingId: string;
  guestId: string;
  guestName: string;
  amount: number;
  method: 'QRIS' | 'Bank Transfer' | 'Virtual Account' | 'E-Wallet';
  provider?: string;
  status: PaymentStatus;
  proofUrl?: string;
  transactionTime: string;
  verifiedAt?: string;
  notes?: string;
  vaNumber?: string;
  bankName?: string;
}

export interface Destination {
  slug: string;
  name: string;
  tagline: string;
  description: string;
  vibe: string;
  highlights: string[];
  villaCount: number;
  image: string;
}

export interface AuditLog {
  id: string;
  action: string;
  entity: string;
  user: string;
  timestamp: string;
  details: string;
}

export interface NotificationItem {
  id: string;
  title: string;
  message: string;
  timestamp: string;
  read: boolean;
  type: 'booking' | 'payment' | 'system';
  link?: string;
}

export type InvitationStatus = 'PENDING' | 'ACCEPTED' | 'REVOKED' | 'EXPIRED';

export interface OwnerInvitation {
  id: string;
  email: string;
  tokenHash: string; // SHA-256 hash of random token
  allowedRole: Role; // Always 'OWNER'
  status: InvitationStatus;
  expiresAt: string; // ISO 8601 timestamp
  createdBy: string; // ID of the authorizer owner
  createdByName?: string;
  createdAt: string; // ISO 8601 timestamp
  usedAt?: string;
  revokedAt?: string;
  notes?: string;
}
