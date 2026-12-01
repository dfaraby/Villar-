import { and, desc, eq, lte, sql } from 'drizzle-orm';
import { db } from './index.ts';
import { ownerInvitations } from './schema.ts';

export type DbInvitation = typeof ownerInvitations.$inferSelect;

export interface ApiInvitation {
  id: string;
  email: string;
  token_hash: string;
  tokenHash: string;
  role: 'OWNER';
  allowedRole: 'OWNER';
  status: 'PENDING' | 'ACCEPTED' | 'REVOKED' | 'EXPIRED';
  created_at: string;
  createdAt: string;
  expires_at: string;
  expiresAt: string;
  created_by: string;
  createdBy: string;
  createdByName?: string;
  used_at?: string;
  usedAt?: string;
  revoked_at?: string;
  revokedAt?: string;
  notes?: string;
}

export function mapInvitation(row: DbInvitation): ApiInvitation {
  const createdISO = row.createdAt.toISOString();
  const expiresISO = row.expiresAt.toISOString();
  const usedISO = row.usedAt ? row.usedAt.toISOString() : undefined;
  const revokedISO = row.revokedAt ? row.revokedAt.toISOString() : undefined;

  return {
    id: row.id,
    email: row.email,
    token_hash: row.tokenHash,
    tokenHash: row.tokenHash,
    role: 'OWNER',
    allowedRole: 'OWNER',
    status: row.status as ApiInvitation['status'],
    created_at: createdISO,
    createdAt: createdISO,
    expires_at: expiresISO,
    expiresAt: expiresISO,
    created_by: row.createdBy,
    createdBy: row.createdBy,
    createdByName: row.createdByName || undefined,
    used_at: usedISO,
    usedAt: usedISO,
    revoked_at: revokedISO,
    revokedAt: revokedISO,
    notes: row.notes || undefined,
  };
}

export async function listInvitations(): Promise<ApiInvitation[]> {
  try {
    const now = new Date();
    // Auto-mark expired PENDING invitations in UTC
    await db
      .update(ownerInvitations)
      .set({ status: 'EXPIRED' })
      .where(and(eq(ownerInvitations.status, 'PENDING'), lte(ownerInvitations.expiresAt, now)));

    const rows = await db
      .select()
      .from(ownerInvitations)
      .orderBy(desc(ownerInvitations.createdAt));

    return rows.map(mapInvitation);
  } catch (error) {
    console.error('Database listInvitations failed:', error);
    throw new Error('Database query failed. Please try again later.', { cause: error });
  }
}

export async function createInvitationRecord(input: {
  id: string;
  email: string;
  tokenHash: string;
  expiresAt: Date;
  createdBy: string;
  createdByName?: string;
  notes?: string;
  createdAt: Date;
}): Promise<ApiInvitation> {
  const cleanEmail = input.email.trim().toLowerCase();
  try {
    const now = new Date();
    // Auto-revoke existing PENDING invitations for the same email
    await db
      .update(ownerInvitations)
      .set({ status: 'REVOKED', revokedAt: now })
      .where(
        and(
          sql`lower(${ownerInvitations.email}) = ${cleanEmail}`,
          eq(ownerInvitations.status, 'PENDING')
        )
      );

    const [created] = await db
      .insert(ownerInvitations)
      .values({
        id: input.id,
        email: cleanEmail,
        tokenHash: input.tokenHash,
        allowedRole: 'OWNER',
        status: 'PENDING',
        expiresAt: input.expiresAt,
        createdBy: input.createdBy,
        createdByName: input.createdByName || null,
        notes: input.notes || null,
        createdAt: input.createdAt,
      })
      .returning();

    return mapInvitation(created);
  } catch (error) {
    console.error('Database createInvitationRecord failed:', error);
    throw new Error('Database query failed. Please try again later.', { cause: error });
  }
}

export async function findInvitationById(id: string): Promise<ApiInvitation | null> {
  try {
    const rows = await db
      .select()
      .from(ownerInvitations)
      .where(eq(ownerInvitations.id, id))
      .limit(1);
    return rows[0] ? mapInvitation(rows[0]) : null;
  } catch (error) {
    console.error('Database findInvitationById failed:', error);
    throw new Error('Database query failed. Please try again later.', { cause: error });
  }
}

export async function revokeInvitationRecord(id: string): Promise<ApiInvitation | null> {
  try {
    const [updated] = await db
      .update(ownerInvitations)
      .set({
        status: 'REVOKED',
        revokedAt: new Date(),
      })
      .where(eq(ownerInvitations.id, id))
      .returning();
    return updated ? mapInvitation(updated) : null;
  } catch (error) {
    console.error('Database revokeInvitationRecord failed:', error);
    throw new Error('Database query failed. Please try again later.', { cause: error });
  }
}

export async function findInvitationByTokenHash(tokenHash: string): Promise<ApiInvitation | null> {
  try {
    const rows = await db
      .select()
      .from(ownerInvitations)
      .where(eq(ownerInvitations.tokenHash, tokenHash))
      .limit(1);
    const row = rows[0];
    if (!row) return null;

    if (row.status === 'PENDING' && row.expiresAt.getTime() <= Date.now()) {
      const [expiredRow] = await db
        .update(ownerInvitations)
        .set({ status: 'EXPIRED' })
        .where(eq(ownerInvitations.id, row.id))
        .returning();
      return mapInvitation(expiredRow || row);
    }

    return mapInvitation(row);
  } catch (error) {
    console.error('Database findInvitationByTokenHash failed:', error);
    throw new Error('Database query failed. Please try again later.', { cause: error });
  }
}

export async function markInvitationAccepted(id: string, usedAt: Date): Promise<ApiInvitation | null> {
  try {
    const [updated] = await db
      .update(ownerInvitations)
      .set({
        status: 'ACCEPTED',
        usedAt,
      })
      .where(and(eq(ownerInvitations.id, id), eq(ownerInvitations.status, 'PENDING')))
      .returning();
    return updated ? mapInvitation(updated) : null;
  } catch (error) {
    console.error('Database markInvitationAccepted failed:', error);
    throw new Error('Database query failed. Please try again later.', { cause: error });
  }
}
