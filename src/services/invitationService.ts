import { OwnerInvitation, User, AuditLog, InvitationStatus } from '../types';
import { hashTokenSHA256, generateSecureToken } from './cryptoUtils';

const STORAGE_INVITATIONS_KEY = 'villare_owner_invitations';
const STORAGE_AUDIT_LOGS_KEY = 'villare_audit_logs';
const STORAGE_ACCOUNTS_KEY = 'villare_registered_accounts';

export interface StoredAccount {
  user: User;
  password: string;
}

// Helper to access stored registered accounts
export function getStoredAccounts(): StoredAccount[] {
  const data = localStorage.getItem(STORAGE_ACCOUNTS_KEY);
  if (data) {
    try {
      const parsed = JSON.parse(data);
      if (Array.isArray(parsed)) return parsed;
    } catch {
      // ignore
    }
  }
  return [];
}

export function saveStoredAccounts(accounts: StoredAccount[]): void {
  localStorage.setItem(STORAGE_ACCOUNTS_KEY, JSON.stringify(accounts));
}

// Audit Logs
export function getAuditLogs(): AuditLog[] {
  const data = localStorage.getItem(STORAGE_AUDIT_LOGS_KEY);
  if (data) {
    try {
      const parsed = JSON.parse(data);
      if (Array.isArray(parsed)) return parsed;
    } catch {
      // ignore
    }
  }
  return [];
}

export function addAuditLog(action: string, entity: string, userName: string, details: string): void {
  const logs = getAuditLogs();
  const newLog: AuditLog = {
    id: `log-${Date.now()}-${Math.random().toString(36).substring(2, 7)}`,
    action,
    entity,
    user: userName,
    timestamp: new Date().toISOString(),
    details,
  };
  const updated = [newLog, ...logs].slice(0, 100);
  localStorage.setItem(STORAGE_AUDIT_LOGS_KEY, JSON.stringify(updated));
}

/**
 * Normalizes an invitation object whether returned by backend (snake_case)
 * or stored in localStorage (camelCase).
 */
export function normalizeInvitation(item: any): OwnerInvitation {
  const expStr = item.expires_at || item.expiresAt;
  const createdStr = item.created_at || item.createdAt || new Date().toISOString();

  // Validate expiration timestamp. If missing or invalid, default to 24h from created
  let validExp = expStr;
  if (!expStr || isNaN(new Date(expStr).getTime())) {
    validExp = new Date(new Date(createdStr).getTime() + 24 * 3600 * 1000).toISOString();
  } else {
    validExp = new Date(expStr).toISOString();
  }

  return {
    id: String(item.id),
    email: String(item.email).trim().toLowerCase(),
    tokenHash: String(item.token_hash || item.tokenHash || ''),
    allowedRole: 'OWNER',
    status: (item.status || 'PENDING') as InvitationStatus,
    expiresAt: validExp,
    createdBy: String(item.created_by || item.createdBy || 'usr-owner-01'),
    createdByName: item.createdByName || item.created_by_name || 'Bramantyo Danuartha',
    createdAt: new Date(createdStr).toISOString(),
    usedAt: item.used_at || item.usedAt ? new Date(item.used_at || item.usedAt).toISOString() : undefined,
    revokedAt: item.revoked_at || item.revokedAt ? new Date(item.revoked_at || item.revokedAt).toISOString() : undefined,
    notes: item.notes || undefined,
  };
}

// Invitations Store
export function getStoredInvitations(): OwnerInvitation[] {
  const data = localStorage.getItem(STORAGE_INVITATIONS_KEY);
  if (data) {
    try {
      const parsed = JSON.parse(data);
      if (Array.isArray(parsed)) {
        const nowMs = Date.now();
        return parsed.map((item) => {
          const inv = normalizeInvitation(item);
          const expTime = new Date(inv.expiresAt).getTime();
          if (inv.status === 'PENDING' && expTime <= nowMs) {
            return { ...inv, status: 'EXPIRED' as const };
          }
          return inv;
        });
      }
    } catch {
      // ignore
    }
  }
  return [];
}

export function saveStoredInvitations(invitations: OwnerInvitation[]): void {
  const normalized = invitations.map(normalizeInvitation);
  localStorage.setItem(STORAGE_INVITATIONS_KEY, JSON.stringify(normalized));
}

/**
 * Sync invitations from backend API if available, updating localStorage cache
 */
export async function syncInvitationsFromServer(authToken?: string | null): Promise<OwnerInvitation[]> {
  try {
    const headers: Record<string, string> = { Accept: 'application/json' };
    if (authToken) {
      headers['Authorization'] = `Bearer ${authToken}`;
    }
    const res = await fetch('/api/owner/invitations', { headers });
    if (res.ok) {
      const json = await res.json();
      if (json.success && Array.isArray(json.data)) {
        const serverList = json.data.map(normalizeInvitation);
        saveStoredInvitations(serverList);
        return serverList;
      }
    }
  } catch {
    // If backend request fails, silently fallback to localStorage
  }
  return getStoredInvitations();
}

/**
 * Sync audit logs from backend API if available
 */
export async function syncAuditLogsFromServer(authToken?: string | null): Promise<AuditLog[]> {
  try {
    const headers: Record<string, string> = { Accept: 'application/json' };
    if (authToken) {
      headers['Authorization'] = `Bearer ${authToken}`;
    }
    const res = await fetch('/api/audit-logs', { headers });
    if (res.ok) {
      const json = await res.json();
      if (Array.isArray(json.data)) {
        localStorage.setItem(STORAGE_AUDIT_LOGS_KEY, JSON.stringify(json.data));
        return json.data;
      }
    }
  } catch {
    // fallback to localStorage
  }
  return getAuditLogs();
}

/**
 * Bootstrap check: returns true ONLY if there are no existing OWNER accounts.
 */
export function canBootstrapOwner(): boolean {
  const accounts = getStoredAccounts();
  const hasOwner = accounts.some((a) => a.user.role === 'OWNER');
  return !hasOwner;
}

export async function bootstrapInitialOwner(payload: {
  name: string;
  email: string;
  phone: string;
  password: string;
}): Promise<{ success: boolean; user?: User; error?: string }> {
  if (!canBootstrapOwner()) {
    return {
      success: false,
      error: 'Proses bootstrap dinonaktifkan: Sistem sudah memiliki akun Owner terdaftar.',
    };
  }

  const cleanEmail = payload.email.trim().toLowerCase();
  const cleanName = payload.name.trim();
  const cleanPhone = payload.phone.trim();
  const cleanPassword = payload.password.trim();

  if (!cleanName || !cleanEmail || !cleanPhone || cleanPassword.length < 6) {
    return { success: false, error: 'Data registrasi tidak lengkap atau kata sandi kurang dari 6 karakter.' };
  }

  const accounts = getStoredAccounts();
  const newUser: User = {
    id: `usr-owner-${Date.now()}`,
    name: cleanName,
    email: cleanEmail,
    phone: cleanPhone,
    role: 'OWNER',
    createdAt: new Date().toISOString(),
  };

  accounts.push({ user: newUser, password: cleanPassword });
  saveStoredAccounts(accounts);

  addAuditLog('INITIAL_OWNER_BOOTSTRAP', 'User', cleanName, `Bootstrap Initial Owner dibuat untuk ${cleanEmail}`);
  return { success: true, user: newUser };
}

/**
 * Create Owner Invitation:
 * Authorized ONLY for users with role 'OWNER'.
 * Posts to backend /api/owner/invitations first, falls back to local generation.
 */
export async function createOwnerInvitation(
  creator: User,
  email: string,
  expiresInHours: number = 24,
  notes?: string,
  authTokenOverride?: string
): Promise<{ success: boolean; invitation?: OwnerInvitation; rawToken?: string; inviteUrl?: string; error?: string }> {
  if (creator.role !== 'OWNER') {
    return {
      success: false,
      error: '403 Forbidden: Hanya akun dengan peran OWNER yang berwenang membuat undangan Owner.',
    };
  }

  const cleanEmail = email.trim().toLowerCase();
  const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
  if (!emailRegex.test(cleanEmail)) {
    return { success: false, error: 'Format alamat email tidak valid.' };
  }

  const authToken = authTokenOverride || `mock-jwt-token-${creator.role.toLowerCase()}-${creator.id}`;

  // 1. Try Backend API
  try {
    const res = await fetch('/api/owner/invitations', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${authToken}`,
      },
      body: JSON.stringify({
        email: cleanEmail,
        expiresInHours,
        notes,
      }),
    });

    if (res.ok) {
      const json = await res.json();
      if (json.success && json.invitation) {
        const normalized = normalizeInvitation(json.invitation);
        const currentList = getStoredInvitations().filter((i) => i.id !== normalized.id);
        currentList.unshift(normalized);
        saveStoredInvitations(currentList);

        const inviteUrl =
          typeof window !== 'undefined' && json.rawToken
            ? `${window.location.origin}/register/owner?token=${encodeURIComponent(json.rawToken)}&email=${encodeURIComponent(cleanEmail)}`
            : json.inviteUrl;

        return {
          success: true,
          invitation: normalized,
          rawToken: json.rawToken,
          inviteUrl,
        };
      }
    } else {
      const errJson = await res.json().catch(() => ({}));
      return {
        success: false,
        error: errJson.error || `Gagal membuat undangan (HTTP ${res.status}).`,
      };
    }
  } catch {
    // network fallback to local creation
  }

  // 2. Local Fallback Creation
  const accounts = getStoredAccounts();
  const existingAccount = accounts.find((a) => a.user.email.toLowerCase() === cleanEmail);
  if (existingAccount && existingAccount.user.role === 'OWNER') {
    return { success: false, error: `Email ${cleanEmail} sudah terdaftar sebagai Owner di sistem.` };
  }

  const invitations = getStoredInvitations();
  for (const inv of invitations) {
    if (inv.email.toLowerCase() === cleanEmail && inv.status === 'PENDING') {
      inv.status = 'REVOKED';
      inv.revokedAt = new Date().toISOString();
    }
  }

  const rawToken = generateSecureToken(32);
  const tokenHash = await hashTokenSHA256(rawToken);

  const now = new Date();
  const hours = Math.max(1, Number(expiresInHours) || 24);
  const expiresAt = new Date(now.getTime() + hours * 3600 * 1000).toISOString();
  const createdAt = now.toISOString();

  const newInvitation: OwnerInvitation = {
    id: `inv-${Date.now()}-${Math.random().toString(36).substring(2, 7)}`,
    email: cleanEmail,
    tokenHash,
    allowedRole: 'OWNER',
    status: 'PENDING',
    expiresAt,
    createdBy: creator.id,
    createdByName: creator.name,
    createdAt,
    notes: notes?.trim() || undefined,
  };

  invitations.unshift(newInvitation);
  saveStoredInvitations(invitations);

  addAuditLog(
    'OWNER_INVITATION_CREATED',
    'OwnerInvitation',
    creator.name,
    `Undangan Owner dibuat untuk ${cleanEmail} (berlaku ${hours} jam). Hash: ${tokenHash.substring(0, 16)}...`
  );

  const inviteUrl = `${window.location.origin}/register/owner?token=${rawToken}&email=${encodeURIComponent(cleanEmail)}`;

  return {
    success: true,
    invitation: newInvitation,
    rawToken,
    inviteUrl,
  };
}

export type VerificationCode =
  | 'VALID'
  | 'EXPIRED'
  | 'REVOKED'
  | 'ALREADY_USED'
  | 'INVALID'
  | 'MISSING_TOKEN'
  | 'SERVER_ERROR';

/**
 * Verify Invitation Token:
 * Verifies with Backend API first, falls back to local storage cache.
 * Returns distinct error codes so frontend displays precise states.
 */
export async function verifyInvitationToken(
  rawToken: string
): Promise<{ valid: boolean; code: VerificationCode; invitation?: OwnerInvitation; error?: string }> {
  const token = (rawToken || '').trim();
  if (!token) {
    return {
      valid: false,
      code: 'MISSING_TOKEN',
      error: 'Token undangan tidak disertakan pada tautan.',
    };
  }

  // 1. Try Backend API
  try {
    const res = await fetch(`/api/invitations/verify?token=${encodeURIComponent(token)}`);
    const json = await res.json().catch(() => ({}));

    if (res.ok && json.valid && json.invitation) {
      const normalized = normalizeInvitation(json.invitation);
      return {
        valid: true,
        code: 'VALID',
        invitation: normalized,
      };
    }

    if (res.status === 410 || json.code === 'EXPIRED') {
      return {
        valid: false,
        code: 'EXPIRED',
        error: json.error || 'Masa berlaku undangan ini telah habis (kedaluwarsa).',
      };
    }

    if (res.status === 409) {
      if (json.code === 'REVOKED') {
        return {
          valid: false,
          code: 'REVOKED',
          error: json.error || 'Undangan ini telah dicabut oleh pengelola sistem Villaré.',
        };
      }
      if (json.code === 'ALREADY_USED') {
        return {
          valid: false,
          code: 'ALREADY_USED',
          error: json.error || 'Token undangan ini sudah pernah digunakan untuk pendaftaran akun Owner.',
        };
      }
    }

    if (res.status === 404 || json.code === 'INVALID') {
      return {
        valid: false,
        code: 'INVALID',
        error: json.error || 'Token undangan tidak valid atau tidak terdaftar dalam sistem.',
      };
    }
  } catch {
    // Network offline: continue to check localStorage cache
  }

  // 2. Local Fallback Verification
  const tokenHash = await hashTokenSHA256(token);
  const invitations = getStoredInvitations();
  const found = invitations.find((inv) => inv.tokenHash === tokenHash);

  if (!found) {
    return {
      valid: false,
      code: 'INVALID',
      error: 'Token undangan tidak valid atau tidak terdaftar dalam sistem.',
    };
  }

  if (found.status === 'ACCEPTED') {
    return {
      valid: false,
      code: 'ALREADY_USED',
      invitation: found,
      error: 'Token undangan ini sudah pernah digunakan untuk pendaftaran akun Owner.',
    };
  }

  if (found.status === 'REVOKED') {
    return {
      valid: false,
      code: 'REVOKED',
      invitation: found,
      error: 'Undangan ini telah dicabut oleh pengelola sistem Villaré.',
    };
  }

  const nowMs = Date.now();
  const expTime = new Date(found.expiresAt).getTime();
  if (isNaN(expTime) || expTime <= nowMs) {
    found.status = 'EXPIRED';
    saveStoredInvitations(invitations);
    return {
      valid: false,
      code: 'EXPIRED',
      invitation: found,
      error: 'Masa berlaku undangan ini telah habis (kedaluwarsa). Silakan hubungi pengelola untuk undangan baru.',
    };
  }

  return { valid: true, code: 'VALID', invitation: found };
}

/**
 * Accept Owner Invitation:
 * Registers the user as 'OWNER', marks invitation as 'ACCEPTED', logs audit.
 */
export async function acceptOwnerInvitation(
  rawToken: string,
  payload: { name: string; phone: string; password: string }
): Promise<{ success: boolean; user?: User; error?: string }> {
  const token = (rawToken || '').trim();
  const cleanName = payload.name.trim();
  const cleanPhone = payload.phone.trim();
  const cleanPassword = payload.password.trim();

  if (!cleanName || !cleanPhone || cleanPassword.length < 6) {
    return { success: false, error: 'Mohon lengkapi seluruh isian dan gunakan kata sandi minimal 6 karakter.' };
  }

  // 1. Try Backend API
  try {
    const res = await fetch('/api/invitations/accept', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        token,
        name: cleanName,
        phone: cleanPhone,
        password: cleanPassword,
      }),
    });

    const json = await res.json().catch(() => ({}));
    if (res.ok && json.success && json.user) {
      // Sync local storage
      const accounts = getStoredAccounts();
      const existingIdx = accounts.findIndex((a) => a.user.id === json.user.id);
      if (existingIdx !== -1) {
        accounts[existingIdx] = { user: json.user, password: cleanPassword };
      } else {
        accounts.push({ user: json.user, password: cleanPassword });
      }
      saveStoredAccounts(accounts);

      if (json.token) {
        localStorage.setItem('villare_auth_token', json.token);
      }

      // Mark local invitation as ACCEPTED if present
      const invitations = getStoredInvitations();
      const tokenHash = await hashTokenSHA256(token);
      const inv = invitations.find((i) => i.tokenHash === tokenHash);
      if (inv) {
        inv.status = 'ACCEPTED';
        inv.usedAt = new Date().toISOString();
        saveStoredInvitations(invitations);
      }

      return { success: true, user: json.user };
    } else if (json.error) {
      return { success: false, error: json.error };
    }
  } catch {
    // Network fallback
  }

  // 2. Local Fallback Acceptance
  const verification = await verifyInvitationToken(token);
  if (!verification.valid || !verification.invitation) {
    return { success: false, error: verification.error || 'Verifikasi undangan gagal.' };
  }

  const invitation = verification.invitation;
  const accounts = getStoredAccounts();
  const existing = accounts.find((a) => a.user.email.toLowerCase() === invitation.email.toLowerCase());
  if (existing && existing.user.role === 'OWNER') {
    return { success: false, error: 'Alamat email ini sudah terdaftar sebagai Owner di sistem.' };
  }

  const newOwner: User = {
    id: `usr-owner-${Date.now()}`,
    name: cleanName,
    email: invitation.email,
    phone: cleanPhone,
    role: 'OWNER',
    avatar: 'https://images.unsplash.com/photo-1534528741775-53994a69daeb?auto=format&fit=crop&w=400&q=80',
    createdAt: new Date().toISOString(),
  };

  accounts.push({ user: newOwner, password: cleanPassword });
  saveStoredAccounts(accounts);

  const invitations = getStoredInvitations();
  const invIdx = invitations.findIndex((i) => i.id === invitation.id);
  if (invIdx !== -1) {
    invitations[invIdx].status = 'ACCEPTED';
    invitations[invIdx].usedAt = new Date().toISOString();
    saveStoredInvitations(invitations);
  }

  addAuditLog(
    'OWNER_INVITATION_ACCEPTED',
    'User',
    cleanName,
    `Akun Owner baru berhasil diaktifkan melalui undangan untuk ${invitation.email}`
  );

  return { success: true, user: newOwner };
}

/**
 * Revoke Owner Invitation:
 * Authorized ONLY for users with role 'OWNER'.
 * Calls Backend API first, updates local cache.
 */
export async function revokeOwnerInvitation(
  caller: User,
  invitationId: string,
  authTokenOverride?: string
): Promise<{ success: boolean; error?: string }> {
  if (caller.role !== 'OWNER') {
    return {
      success: false,
      error: '403 Forbidden: Hanya akun dengan peran OWNER yang berwenang mencabut undangan.',
    };
  }

  const authToken = authTokenOverride || `mock-jwt-token-${caller.role.toLowerCase()}-${caller.id}`;

  // 1. Try Backend API
  try {
    const res = await fetch(`/api/owner/invitations/${encodeURIComponent(invitationId)}/revoke`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${authToken}`,
      },
    });

    const json = await res.json().catch(() => ({}));
    if (res.ok && json.success) {
      // Update local storage cache
      const invitations = getStoredInvitations();
      const found = invitations.find((i) => i.id === invitationId);
      if (found) {
        found.status = 'REVOKED';
        found.revokedAt = new Date().toISOString();
        saveStoredInvitations(invitations);
      }
      return { success: true };
    } else {
      return {
        success: false,
        error: json.error || `Gagal mencabut undangan (HTTP ${res.status}).`,
      };
    }
  } catch {
    // Network fallback
  }

  // 2. Local Fallback Revoke
  const invitations = getStoredInvitations();
  const found = invitations.find((i) => i.id === invitationId);

  if (!found) {
    return { success: false, error: 'Undangan tidak ditemukan.' };
  }

  if (found.status === 'ACCEPTED') {
    return { success: false, error: 'Tidak dapat mencabut undangan yang sudah digunakan.' };
  }

  found.status = 'REVOKED';
  found.revokedAt = new Date().toISOString();
  saveStoredInvitations(invitations);

  addAuditLog(
    'OWNER_INVITATION_REVOKED',
    'OwnerInvitation',
    caller.name,
    `Undangan Owner untuk ${found.email} telah dicabut.`
  );

  return { success: true };
}
