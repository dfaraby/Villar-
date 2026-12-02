import crypto from 'crypto';
import { and, eq, desc, sql } from 'drizzle-orm';
import { db } from './index.ts';
import { users } from './schema.ts';

export type DbUser = typeof users.$inferSelect;

export function hashPassword(password: string): string {
  const salt = crypto.randomBytes(16).toString('hex');
  const derived = crypto.scryptSync(password, salt, 64).toString('hex');
  return `scrypt$${salt}$${derived}`;
}

export function verifyPassword(password: string, storedUser: { passwordHash?: string | null }): boolean {
  if (typeof storedUser?.passwordHash === 'string' && storedUser.passwordHash.startsWith('scrypt$')) {
    const parts = storedUser.passwordHash.split('$');
    if (parts.length !== 3) return false;
    const [, salt, hashHex] = parts;
    try {
      const derived = crypto.scryptSync(password, salt, 64);
      const storedBuf = Buffer.from(hashHex, 'hex');
      if (derived.length !== storedBuf.length) return false;
      return crypto.timingSafeEqual(derived, storedBuf);
    } catch {
      return false;
    }
  }
  return false;
}

export function sanitizeUser(u: DbUser) {
  return {
    id: u.uid,
    dbId: u.id,
    uid: u.uid,
    name: u.name,
    email: u.email,
    phone: u.phone,
    role: u.role as 'OWNER' | 'GUEST',
    avatar: u.avatar || undefined,
    notes: u.notes || undefined,
    createdAt: u.createdAt instanceof Date ? u.createdAt.toISOString() : String(u.createdAt),
    updatedAt: u.updatedAt instanceof Date ? u.updatedAt.toISOString() : String(u.updatedAt),
    passwordUpdatedAt: u.passwordUpdatedAt
      ? u.passwordUpdatedAt instanceof Date
        ? u.passwordUpdatedAt.toISOString()
        : String(u.passwordUpdatedAt)
      : undefined,
    hasPassword: Boolean(u.passwordHash),
    authProvider: u.passwordHash ? 'Email & Kata Sandi (scrypt)' : 'Google Sign-In / OAuth',
  };
}

/**
 * Lazy seed helper called during request handling (never at server startup).
 */
export async function ensureSeedUsers(): Promise<void> {
  try {
    const existing = await db.select({ uid: users.uid }).from(users).limit(1);
    if (existing.length > 0) return;

    await db
      .insert(users)
      .values([
        {
          uid: 'usr-owner-01',
          name: 'Bramantyo Danuartha',
          email: 'owner@example.com',
          phone: '+62 812-9876-5432',
          role: 'OWNER',
          passwordHash: hashPassword('Owner123!'),
          avatar: 'https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?auto=format&fit=crop&w=400&q=80',
          createdAt: new Date('2025-01-10T08:00:00Z'),
          updatedAt: new Date('2025-01-10T08:00:00Z'),
        },
        {
          uid: 'usr-guest-01',
          name: 'Anindya Larasati',
          email: 'guest@example.com',
          phone: '+62 813-1122-3344',
          role: 'GUEST',
          passwordHash: hashPassword('Guest123!'),
          avatar: 'https://images.unsplash.com/photo-1494790108377-be9c29b29330?auto=format&fit=crop&w=400&q=80',
          createdAt: new Date('2025-02-15T10:30:00Z'),
          updatedAt: new Date('2025-02-15T10:30:00Z'),
        },
      ])
      .onConflictDoNothing();
  } catch (error) {
    console.error('Database seed failed:', error);
    throw new Error('Database initialization failed. Please try again later.', { cause: error });
  }
}

/**
 * Upserts a Firebase Auth user into Cloud SQL safely on concurrent requests.
 * New accounts created via Google Sign-In are strictly assigned role 'GUEST'.
 */
export async function getOrCreateUser(
  uid: string,
  email: string,
  name?: string,
  avatar?: string
): Promise<DbUser> {
  const cleanEmail = email.trim().toLowerCase();
  const displayName = (name || cleanEmail.split('@')[0] || 'Tamu Villaré').trim();

  try {
    await ensureSeedUsers();

    // Check if an account already exists with this email (e.g., invited Owner or existing Guest)
    const byEmail = await db
      .select()
      .from(users)
      .where(sql`lower(${users.email}) = ${cleanEmail}`)
      .limit(1);

    if (byEmail.length > 0) {
      const existing = byEmail[0];
      const [updated] = await db
        .update(users)
        .set({
          avatar: existing.avatar || avatar || null,
          updatedAt: new Date(),
        })
        .where(eq(users.id, existing.id))
        .returning();
      return updated || existing;
    }

    const result = await db
      .insert(users)
      .values({
        uid,
        name: displayName,
        email: cleanEmail,
        phone: '',
        role: 'GUEST',
        avatar: avatar || null,
      })
      .onConflictDoUpdate({
        target: users.uid,
        set: {
          email: cleanEmail,
          updatedAt: new Date(),
        },
      })
      .returning();

    return result[0];
  } catch (error) {
    console.error('Database getOrCreateUser failed:', error);
    throw new Error('Database query failed. Please try again later.', { cause: error });
  }
}

export async function findUserByUid(uid: string): Promise<DbUser | null> {
  try {
    await ensureSeedUsers();
    const rows = await db.select().from(users).where(eq(users.uid, uid)).limit(1);
    return rows[0] || null;
  } catch (error) {
    console.error('Database findUserByUid failed:', error);
    throw new Error('Database query failed. Please try again later.', { cause: error });
  }
}

export async function findUserByEmail(email: string): Promise<DbUser | null> {
  const cleanEmail = email.trim().toLowerCase();
  try {
    await ensureSeedUsers();
    const rows = await db
      .select()
      .from(users)
      .where(sql`lower(${users.email}) = ${cleanEmail}`)
      .limit(1);
    return rows[0] || null;
  } catch (error) {
    console.error('Database findUserByEmail failed:', error);
    throw new Error('Database query failed. Please try again later.', { cause: error });
  }
}

export async function listGuestUsers(): Promise<DbUser[]> {
  try {
    await ensureSeedUsers();
    return await db
      .select()
      .from(users)
      .where(eq(users.role, 'GUEST'))
      .orderBy(desc(users.createdAt));
  } catch (error) {
    console.error('Database listGuestUsers failed:', error);
    throw new Error('Database query failed. Please try again later.', { cause: error });
  }
}

export async function createPasswordUser(input: {
  uid: string;
  name: string;
  email: string;
  phone: string;
  role: 'OWNER' | 'GUEST';
  passwordHash: string;
  avatar?: string;
}): Promise<DbUser> {
  try {
    const now = new Date();
    const [created] = await db
      .insert(users)
      .values({
        uid: input.uid,
        name: input.name,
        email: input.email.trim().toLowerCase(),
        phone: input.phone,
        role: input.role,
        passwordHash: input.passwordHash,
        passwordUpdatedAt: now,
        avatar: input.avatar || null,
        createdAt: now,
        updatedAt: now,
      })
      .returning();
    return created;
  } catch (error) {
    console.error('Database createPasswordUser failed:', error);
    throw new Error('Database query failed. Please try again later.', { cause: error });
  }
}

export async function updateUserProfileByUid(
  uid: string,
  updates: { name?: string; email?: string; phone?: string; avatar?: string; notes?: string }
): Promise<DbUser | null> {
  try {
    const setPayload: Record<string, unknown> = { updatedAt: new Date() };
    if (typeof updates.name === 'string') setPayload.name = updates.name.trim();
    if (typeof updates.email === 'string') setPayload.email = updates.email.trim().toLowerCase();
    if (typeof updates.phone === 'string') setPayload.phone = updates.phone.trim();
    if (typeof updates.avatar === 'string') setPayload.avatar = updates.avatar.trim() || null;
    if (typeof updates.notes === 'string') setPayload.notes = updates.notes.trim() || null;

    const [updated] = await db
      .update(users)
      .set(setPayload)
      .where(eq(users.uid, uid))
      .returning();
    return updated || null;
  } catch (error) {
    console.error('Database updateUserProfileByUid failed:', error);
    throw new Error('Database query failed. Please try again later.', { cause: error });
  }
}

export async function updateUserPasswordByUid(uid: string, passwordHash: string): Promise<DbUser | null> {
  try {
    const now = new Date();
    const [updated] = await db
      .update(users)
      .set({
        passwordHash,
        passwordUpdatedAt: now,
        updatedAt: now,
      })
      .where(eq(users.uid, uid))
      .returning();
    return updated || null;
  } catch (error) {
    console.error('Database updateUserPasswordByUid failed:', error);
    throw new Error('Database query failed. Please try again later.', { cause: error });
  }
}

export async function deleteGuestUserByUid(uid: string): Promise<DbUser | null> {
  try {
    const [deleted] = await db
      .delete(users)
      .where(and(eq(users.uid, uid), eq(users.role, 'GUEST')))
      .returning();
    return deleted || null;
  } catch (error) {
    console.error('Database deleteGuestUserByUid failed:', error);
    throw new Error('Database query failed. Please try again later.', { cause: error });
  }
}
