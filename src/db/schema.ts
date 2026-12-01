import { relations } from 'drizzle-orm';
import {
  boolean,
  doublePrecision,
  integer,
  jsonb,
  pgTable,
  serial,
  text,
  timestamp,
} from 'drizzle-orm/pg-core';

// 1. Users table (supports Firebase Auth UID & Owner/Guest accounts)
export const users = pgTable('users', {
  id: serial('id').primaryKey(),
  uid: text('uid').notNull().unique(), // Firebase Auth UID or stable app UID (e.g., 'usr-owner-01')
  name: text('name').notNull(),
  email: text('email').notNull().unique(),
  phone: text('phone').notNull().default(''),
  role: text('role').notNull().default('GUEST'), // 'OWNER' | 'GUEST'
  passwordHash: text('password_hash'),
  passwordUpdatedAt: timestamp('password_updated_at', { withTimezone: true }),
  avatar: text('avatar'),
  notes: text('notes'),
  createdAt: timestamp('created_at', { withTimezone: true }).defaultNow().notNull(),
  updatedAt: timestamp('updated_at', { withTimezone: true }).defaultNow().notNull(),
});

// 2. Owner Invitations table
export const ownerInvitations = pgTable('owner_invitations', {
  id: text('id').primaryKey(),
  email: text('email').notNull(),
  tokenHash: text('token_hash').notNull().unique(),
  allowedRole: text('allowed_role').notNull().default('OWNER'),
  status: text('status').notNull().default('PENDING'), // 'PENDING' | 'ACCEPTED' | 'REVOKED' | 'EXPIRED'
  expiresAt: timestamp('expires_at', { withTimezone: true }).notNull(),
  createdBy: text('created_by').notNull(),
  createdByName: text('created_by_name'),
  usedAt: timestamp('used_at', { withTimezone: true }),
  revokedAt: timestamp('revoked_at', { withTimezone: true }),
  notes: text('notes'),
  createdAt: timestamp('created_at', { withTimezone: true }).defaultNow().notNull(),
});

// 3. Audit Logs table
export const auditLogs = pgTable('audit_logs', {
  id: text('id').primaryKey(),
  action: text('action').notNull(),
  entity: text('entity').notNull(),
  user: text('user_name').notNull(),
  details: text('details').notNull(),
  timestamp: timestamp('timestamp', { withTimezone: true }).defaultNow().notNull(),
});

// 4. Properties (Villas) table
export const properties = pgTable('properties', {
  id: text('id').primaryKey(),
  name: text('name').notNull(),
  slug: text('slug').notNull(),
  description: text('description').notNull(),
  location: text('location').notNull(),
  address: text('address').notNull(),
  latitude: doublePrecision('latitude').notNull(),
  longitude: doublePrecision('longitude').notNull(),
  facilities: jsonb('facilities').$type<string[]>().notNull().default([]),
  rules: jsonb('rules').$type<string[]>().notNull().default([]),
  images: jsonb('images').$type<string[]>().notNull().default([]),
  status: text('status').notNull().default('Active'),
  featured: boolean('featured').notNull().default(false),
  rating: doublePrecision('rating').notNull().default(5.0),
  reviewCount: integer('review_count').notNull().default(0),
  createdAt: timestamp('created_at', { withTimezone: true }).defaultNow().notNull(),
  updatedAt: timestamp('updated_at', { withTimezone: true }).defaultNow().notNull(),
});

// 5. Units table
export const units = pgTable('units', {
  id: text('id').primaryKey(),
  propertyId: text('property_id').notNull(),
  propertyName: text('property_name').notNull(),
  propertyLocation: text('property_location').notNull(),
  name: text('name').notNull(),
  unitNumber: text('unit_number').notNull(),
  description: text('description').notNull(),
  price: integer('price').notNull(),
  capacity: integer('capacity').notNull(),
  bedrooms: integer('bedrooms').notNull(),
  bathrooms: integer('bathrooms').notNull(),
  amenities: jsonb('amenities').$type<string[]>().notNull().default([]),
  images: jsonb('images').$type<string[]>().notNull().default([]),
  status: text('status').notNull().default('Available'),
  createdAt: timestamp('created_at', { withTimezone: true }).defaultNow().notNull(),
  updatedAt: timestamp('updated_at', { withTimezone: true }).defaultNow().notNull(),
});

// 6. Bookings table
export const bookings = pgTable('bookings', {
  id: text('id').primaryKey(),
  guestId: text('guest_id').notNull(),
  guestName: text('guest_name').notNull(),
  guestEmail: text('guest_email').notNull(),
  guestPhone: text('guest_phone').notNull(),
  propertyId: text('property_id').notNull(),
  propertyName: text('property_name').notNull(),
  unitId: text('unit_id').notNull(),
  unitName: text('unit_name').notNull(),
  checkIn: text('check_in').notNull(),
  checkOut: text('check_out').notNull(),
  numberOfGuests: integer('number_of_guests').notNull(),
  pricePerNight: integer('price_per_night').notNull(),
  totalNights: integer('total_nights').notNull(),
  subtotal: integer('subtotal').notNull(),
  discount: integer('discount').notNull().default(0),
  additionalFee: integer('additional_fee').notNull().default(0),
  totalPrice: integer('total_price').notNull(),
  bookingStatus: text('booking_status').notNull().default('Pending'),
  paymentStatus: text('payment_status').notNull().default('Waiting Payment'),
  paymentMethod: text('payment_method'),
  notes: text('notes'),
  reviewed: boolean('reviewed').notNull().default(false),
  createdAt: timestamp('created_at', { withTimezone: true }).defaultNow().notNull(),
  updatedAt: timestamp('updated_at', { withTimezone: true }).defaultNow().notNull(),
});

// 7. Payments table
export const payments = pgTable('payments', {
  id: text('id').primaryKey(),
  bookingId: text('booking_id').notNull(),
  guestId: text('guest_id').notNull(),
  guestName: text('guest_name').notNull(),
  amount: integer('amount').notNull(),
  method: text('method').notNull(),
  provider: text('provider'),
  status: text('status').notNull().default('Waiting Payment'),
  proofUrl: text('proof_url'),
  transactionTime: timestamp('transaction_time', { withTimezone: true }).defaultNow().notNull(),
  verifiedAt: timestamp('verified_at', { withTimezone: true }),
  notes: text('notes'),
  vaNumber: text('va_number'),
  bankName: text('bank_name'),
});

// 8. Reviews table
export const reviews = pgTable('reviews', {
  id: text('id').primaryKey(),
  propertyId: text('property_id').notNull(),
  propertyName: text('property_name').notNull(),
  unitId: text('unit_id'),
  unitName: text('unit_name'),
  guestId: text('guest_id').notNull(),
  guestName: text('guest_name').notNull(),
  guestAvatar: text('guest_avatar'),
  rating: integer('rating').notNull(),
  comment: text('comment').notNull(),
  stayDate: text('stay_date'),
  verifiedStay: boolean('verified_stay').notNull().default(true),
  bookingId: text('booking_id'),
  createdAt: timestamp('created_at', { withTimezone: true }).defaultNow().notNull(),
});

// 9. Notifications table
export const notifications = pgTable('notifications', {
  id: text('id').primaryKey(),
  title: text('title').notNull(),
  message: text('message').notNull(),
  timestamp: timestamp('timestamp', { withTimezone: true }).defaultNow().notNull(),
  read: boolean('read').notNull().default(false),
  type: text('type').notNull().default('system'),
  link: text('link'),
});

export const usersRelations = relations(users, ({ many }) => ({
  invitationsCreated: many(ownerInvitations),
}));

export const ownerInvitationsRelations = relations(ownerInvitations, ({ one }) => ({
  creator: one(users, {
    fields: [ownerInvitations.createdBy],
    references: [users.uid],
  }),
}));

