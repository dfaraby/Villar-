import { relations } from 'drizzle-orm';
import { pgTable, serial, text, timestamp } from 'drizzle-orm/pg-core';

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

export const usersRelations = relations(users, ({ many }) => ({
  invitationsCreated: many(ownerInvitations),
}));

export const ownerInvitationsRelations = relations(ownerInvitations, ({ one }) => ({
  creator: one(users, {
    fields: [ownerInvitations.createdBy],
    references: [users.uid],
  }),
}));
