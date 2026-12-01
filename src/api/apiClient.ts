/**
 * Mock Backend API Client with Strict Role Authorization & Security Enforcements.
 * Simulates real REST endpoints with HTTP status codes:
 * - 200 OK
 * - 400 Bad Request
 * - 401 Unauthorized (missing or invalid token)
 * - 403 Forbidden (Guest trying to access Owner endpoints or create invitations)
 * - 404 Not Found
 * - 409 Conflict (e.g. email exists or initial bootstrap rejected)
 */

import { User, Role } from '../types';
import {
  getStoredAccounts,
  saveStoredAccounts,
  getStoredInvitations,
  createOwnerInvitation,
  verifyInvitationToken,
  acceptOwnerInvitation,
  revokeOwnerInvitation,
  getAuditLogs,
  addAuditLog,
  canBootstrapOwner,
  bootstrapInitialOwner,
} from '../services/invitationService';

export interface ApiResponse<T = any> {
  status: number;
  ok: boolean;
  data?: T;
  error?: string;
}

// Helper to extract user from Authorization header token
function authenticateToken(token?: string | null): User | null {
  if (!token) return null;
  const accounts = getStoredAccounts();
  // Token format: "mock-jwt-token-{role}-{userId}"
  for (const acc of accounts) {
    const expected = `mock-jwt-token-${acc.user.role.toLowerCase()}-${acc.user.id}`;
    if (token === expected) {
      return acc.user;
    }
  }
  return null;
}

export const api = {
  /**
   * POST /api/auth/register
   * Strict Guest Registration:
   * Ignores/rejects any `role` supplied in payload. Role is IMMUTABLY 'GUEST'.
   */
  async registerGuest(payload: {
    name: string;
    email: string;
    phone: string;
    password: string;
    role?: any; // If caller sends OWNER, it MUST be rejected or overridden
  }): Promise<ApiResponse<{ user: User; token: string }>> {
    // If request attempts privilege escalation, reject or ignore
    if (payload.role && payload.role !== 'GUEST') {
      // Security enforcement: Reject attempt to self-assign privileged role
      return {
        status: 400,
        ok: false,
        error: 'Registrasi publik hanya diperuntukkan bagi akun Guest (Tamu). Role tidak dapat dipilih manual.',
      };
    }

    const cleanName = payload.name?.trim();
    const cleanEmail = payload.email?.trim().toLowerCase();
    const cleanPhone = payload.phone?.trim();
    const cleanPassword = payload.password?.trim();

    if (!cleanName || !cleanEmail || !cleanPhone || !cleanPassword) {
      return { status: 400, ok: false, error: 'Semua kolom registrasi wajib diisi.' };
    }

    if (cleanPassword.length < 6) {
      return { status: 400, ok: false, error: 'Kata sandi minimal 6 karakter.' };
    }

    const accounts = getStoredAccounts();
    const existing = accounts.find((a) => a.user.email.toLowerCase() === cleanEmail);
    if (existing) {
      return { status: 409, ok: false, error: 'Alamat email sudah terdaftar. Silakan masuk ke akun Anda.' };
    }

    // Role is assigned STRICTLY by backend as 'GUEST'
    const newGuest: User = {
      id: `usr-guest-${Date.now()}`,
      name: cleanName,
      email: cleanEmail,
      phone: cleanPhone,
      role: 'GUEST',
      createdAt: new Date().toISOString(),
    };

    accounts.push({ user: newGuest, password: cleanPassword });
    saveStoredAccounts(accounts);

    addAuditLog('GUEST_REGISTERED', 'User', cleanName, `Pendaftaran akun Guest berhasil untuk ${cleanEmail}`);
    const token = `mock-jwt-token-guest-${newGuest.id}`;

    return {
      status: 201,
      ok: true,
      data: { user: newGuest, token },
    };
  },

  /**
   * POST /api/owner/invitations
   * Restricted to OWNER only.
   */
  async createInvitation(
    authToken: string | null,
    payload: { email: string; expiresInHours?: number; notes?: string }
  ): Promise<ApiResponse<any>> {
    const user = authenticateToken(authToken);
    if (!user) {
      return { status: 401, ok: false, error: '401 Unauthorized: Sesi tidak valid atau belum login.' };
    }

    if (user.role !== 'OWNER') {
      return {
        status: 403,
        ok: false,
        error: '403 Forbidden: Akses ditolak. Hanya pengguna dengan peran OWNER yang dapat membuat undangan.',
      };
    }

    const res = await createOwnerInvitation(user, payload.email, payload.expiresInHours, payload.notes);
    if (!res.success) {
      return { status: 400, ok: false, error: res.error };
    }

    return {
      status: 201,
      ok: true,
      data: {
        invitation: res.invitation,
        rawToken: res.rawToken,
        inviteUrl: res.inviteUrl,
      },
    };
  },

  /**
   * GET /api/owner/invitations
   * Restricted to OWNER only.
   */
  async getInvitations(authToken: string | null): Promise<ApiResponse<any>> {
    const user = authenticateToken(authToken);
    if (!user) {
      return { status: 401, ok: false, error: '401 Unauthorized: Sesi tidak valid.' };
    }

    if (user.role !== 'OWNER') {
      return {
        status: 403,
        ok: false,
        error: '403 Forbidden: Akses ditolak. Tamu (Guest) tidak memiliki izin melihat undangan Owner.',
      };
    }

    const list = getStoredInvitations();
    return { status: 200, ok: true, data: list };
  },

  /**
   * POST /api/owner/invitations/:id/revoke
   * Restricted to OWNER only.
   */
  async revokeInvitation(authToken: string | null, invitationId: string): Promise<ApiResponse<any>> {
    const user = authenticateToken(authToken);
    if (!user) {
      return { status: 401, ok: false, error: '401 Unauthorized.' };
    }

    if (user.role !== 'OWNER') {
      return {
        status: 403,
        ok: false,
        error: '403 Forbidden: Hanya pengguna dengan peran OWNER yang dapat mencabut undangan.',
      };
    }

    const res = await revokeOwnerInvitation(user, invitationId);
    if (!res.success) {
      return { status: 400, ok: false, error: res.error };
    }

    return { status: 200, ok: true, data: { success: true } };
  },

  /**
   * GET /api/invitations/verify?token=...
   * Public invitation validation endpoint with discrete HTTP status codes.
   */
  async verifyInvitation(rawToken: string): Promise<ApiResponse<any> & { code?: string }> {
    const res = await verifyInvitationToken(rawToken);
    if (!res.valid || !res.invitation) {
      const statusCode =
        res.code === 'EXPIRED'
          ? 410
          : res.code === 'REVOKED' || res.code === 'ALREADY_USED'
          ? 409
          : res.code === 'INVALID'
          ? 404
          : 400;
      return { status: statusCode, ok: false, error: res.error, code: res.code };
    }

    return {
      status: 200,
      ok: true,
      code: 'VALID',
      data: {
        valid: true,
        email: res.invitation.email,
        expiresAt: res.invitation.expiresAt,
        notes: res.invitation.notes,
      },
    };
  },

  /**
   * POST /api/invitations/accept
   * Complete owner registration with verified invitation.
   */
  async acceptInvitation(
    rawToken: string,
    payload: { name: string; phone: string; password: string }
  ): Promise<ApiResponse<{ user: User; token: string }>> {
    const res = await acceptOwnerInvitation(rawToken, payload);
    if (!res.success || !res.user) {
      return { status: 400, ok: false, error: res.error };
    }

    const token = `mock-jwt-token-owner-${res.user.id}`;
    return {
      status: 200,
      ok: true,
      data: { user: res.user, token },
    };
  },

  /**
   * GET /api/owner/dashboard
   * Endpoint protection example: returns 403 Forbidden if caller is not an OWNER.
   */
  async getOwnerDashboardData(authToken: string | null): Promise<ApiResponse<any>> {
    const user = authenticateToken(authToken);
    if (!user) {
      return { status: 401, ok: false, error: '401 Unauthorized: Sesi tidak valid.' };
    }

    if (user.role !== 'OWNER') {
      return {
        status: 403,
        ok: false,
        error: '403 Forbidden: Akses ditolak. Tamu (Guest) tidak memiliki akses ke Dashboard Owner.',
      };
    }

    return {
      status: 200,
      ok: true,
      data: {
        authorized: true,
        ownerId: user.id,
        systemStats: { activeVillas: 8, totalRevenue: 142500000 },
      },
    };
  },

  /**
   * PATCH /api/users/me
   * Protect against role changes: ignores or rejects any role manipulation.
   */
  async updateProfile(authToken: string | null, update: Partial<User>): Promise<ApiResponse<User>> {
    const user = authenticateToken(authToken);
    if (!user) {
      return { status: 401, ok: false, error: '401 Unauthorized.' };
    }

    // Role changes are strictly forbidden through regular profile updates
    const safeUpdate = { ...update };
    delete safeUpdate.role; // IMMUTABLE

    const accounts = getStoredAccounts();
    const idx = accounts.findIndex((a) => a.user.id === user.id);
    if (idx !== -1) {
      accounts[idx].user = { ...accounts[idx].user, ...safeUpdate, role: user.role };
      saveStoredAccounts(accounts);
      return { status: 200, ok: true, data: accounts[idx].user };
    }

    return { status: 404, ok: false, error: 'Akun tidak ditemukan.' };
  },

  /**
   * POST /api/owner/bootstrap
   * Secure initial owner bootstrap.
   */
  async bootstrapOwner(payload: {
    name: string;
    email: string;
    phone: string;
    password: string;
  }): Promise<ApiResponse<User>> {
    if (!canBootstrapOwner()) {
      return {
        status: 409,
        ok: false,
        error: '409 Conflict: Sistem sudah memiliki Owner terdaftar. Bootstrap ditutup.',
      };
    }

    const res = await bootstrapInitialOwner(payload);
    if (!res.success || !res.user) {
      return { status: 400, ok: false, error: res.error };
    }

    return { status: 201, ok: true, data: res.user };
  },

  /**
   * GET /api/audit-logs
   * Protected: OWNER only.
   */
  async getAuditLogs(authToken: string | null): Promise<ApiResponse<any>> {
    const user = authenticateToken(authToken);
    if (!user || user.role !== 'OWNER') {
      return { status: 403, ok: false, error: '403 Forbidden.' };
    }
    return { status: 200, ok: true, data: getAuditLogs() };
  },
};
