import 'dotenv/config';
import express, { Response } from 'express';
import fs from 'fs';
import path from 'path';
import crypto from 'crypto';
import { fileURLToPath } from 'url';
import { adminAuth } from './src/lib/firebase-admin.ts';
import { requireAuth, requireOwner, AuthRequest } from './src/middleware/auth.ts';
import {
  createPasswordUser,
  deleteGuestUserByUid,
  findUserByEmail,
  findUserByUid,
  getOrCreateUser,
  hashPassword,
  listGuestUsers,
  sanitizeUser,
  updateUserPasswordByUid,
  updateUserProfileByUid,
  verifyPassword,
} from './src/db/users.ts';
import {
  createInvitationRecord,
  findInvitationById,
  findInvitationByTokenHash,
  listInvitations,
  markInvitationAccepted,
  revokeInvitationRecord,
} from './src/db/invitations.ts';
import { addAuditLog, listAuditLogs } from './src/db/auditLogs.ts';
import {
  cancelBookingRecord,
  createBookingRecord,
  createPropertyRecord,
  createReviewRecord,
  createUnitRecord,
  deleteGuestOperationalData,
  deletePropertyRecord,
  deleteUnitRecord,
  findBookingById,
  getOperationalStateForUser,
  getPublicCatalog,
  markNotificationReadRecord,
  rejectPaymentRecord,
  submitPaymentRecord,
  syncUserProfileToOperationalTables,
  updateBookingStatusRecord,
  updatePropertyRecord,
  updateUnitRecord,
  verifyPaymentRecord,
} from './src/db/villaStore.ts';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const PORT = 3000;

export function sha256(text: string): string {
  return crypto.createHash('sha256').update(text.trim()).digest('hex');
}

async function createApp() {
  const app = express();
  app.use(express.json({ limit: '10mb' }));

  // CORS headers (same-origin only; never allow wildcard on authenticated routes)
  app.use((req, res, next) => {
    const reqOrigin = req.headers.origin;
    const hostHeader = req.get('x-forwarded-host') || req.get('host');
    if (reqOrigin && hostHeader) {
      try {
        const originUrl = new URL(reqOrigin);
        if (originUrl.host === hostHeader) {
          res.header('Access-Control-Allow-Origin', reqOrigin);
          res.header('Vary', 'Origin');
        }
      } catch {
        // ignore invalid origin
      }
    }
    res.header('Access-Control-Allow-Methods', 'GET, POST, PUT, DELETE, PATCH, OPTIONS');
    res.header('Access-Control-Allow-Headers', 'Origin, X-Requested-With, Content-Type, Accept, Authorization');
    if (req.method === 'OPTIONS') {
      return res.sendStatus(200);
    }
    next();
  });

  // Prevent browser/CDN/proxy caching on all API endpoints for real-time cross-device sync
  app.use('/api', (_req, res, next) => {
    res.setHeader('Cache-Control', 'no-store, no-cache, must-revalidate, proxy-revalidate');
    res.setHeader('Pragma', 'no-cache');
    res.setHeader('Expires', '0');
    res.setHeader('Surrogate-Control', 'no-store');
    next();
  });

  // Health endpoint
  app.get(['/api/health', '/api/v1/health'], (_req, res) => {
    res.json({
      status: 'healthy',
      database: 'cloudsql',
      system: 'Villaré — Villa Rental & Management System',
      timeUTC: new Date().toISOString(),
    });
  });

  // =========================================================================
  // AUTHENTICATION ENDPOINTS
  // =========================================================================

  /**
   * POST /api/auth/firebase
   * Verifies Firebase ID token from Google Sign-In and upserts/loads user in Cloud SQL.
   * New Google accounts strictly default to role 'GUEST'.
   */
  app.post('/api/auth/firebase', async (req, res: Response) => {
    const authHeader = req.headers.authorization;
    const headerToken = authHeader?.startsWith('Bearer ') ? authHeader.split('Bearer ')[1]?.trim() : '';
    const bodyToken = typeof req.body?.idToken === 'string' ? req.body.idToken.trim() : '';
    const idToken = headerToken || bodyToken;
    const selectedRole = req.body?.selectedRole;

    if (!idToken) {
      return res.status(401).json({ success: false, error: 'Token Firebase tidak ditemukan.' });
    }

    try {
      const decoded = await adminAuth.verifyIdToken(idToken);
      if (!decoded.email || decoded.email_verified === false) {
        return res.status(401).json({
          success: false,
          error: 'Alamat email akun Google Anda belum terverifikasi.',
        });
      }

      const dbUser = await getOrCreateUser(
        decoded.uid,
        decoded.email,
        decoded.name,
        decoded.picture
      );

      if (selectedRole && dbUser.role !== selectedRole) {
        return res.status(403).json({
          success: false,
          error: `Akun ini terdaftar sebagai ${dbUser.role === 'OWNER' ? 'Owner (Pemilik)' : 'Guest (Tamu)'}. Silakan pilih tab peran yang sesuai.`,
        });
      }

      await addAuditLog('USER_LOGIN_GOOGLE', 'Session', dbUser.name, `Login Google berhasil (${dbUser.role})`).catch(
        (err) => console.error('Audit log error:', err)
      );

      return res.json({
        success: true,
        user: sanitizeUser(dbUser),
      });
    } catch (error) {
      console.error('Firebase auth error:', error);
      return res.status(401).json({
        success: false,
        error: 'Autentikasi Google gagal atau sesi tidak valid.',
      });
    }
  });

  /**
   * POST /api/auth/login
   * Authenticates user against Cloud SQL users table.
   */
  app.post('/api/auth/login', async (req, res: Response) => {
    const { email, password, selectedRole } = req.body || {};
    const cleanEmail = (email || '').trim().toLowerCase();
    const cleanPassword = (password || '').trim();

    if (!cleanEmail || !cleanPassword) {
      return res.status(400).json({ success: false, error: 'Silakan isi email dan kata sandi.' });
    }

    try {
      const found = await findUserByEmail(cleanEmail);

      if (!found) {
        return res.status(401).json({
          success: false,
          error: 'Akun dengan email tersebut belum terdaftar. Silakan lakukan pendaftaran terlebih dahulu.',
        });
      }

      if (!verifyPassword(cleanPassword, found)) {
        return res.status(401).json({
          success: false,
          error: 'Kata sandi tidak sesuai. Silakan periksa kembali kata sandi Anda.',
        });
      }

      if (selectedRole && found.role !== selectedRole) {
        return res.status(403).json({
          success: false,
          error: `Akun ini terdaftar sebagai ${found.role === 'OWNER' ? 'Owner (Pemilik)' : 'Guest (Tamu)'}. Silakan pilih tab peran yang sesuai.`,
        });
      }

      const authToken = `mock-jwt-token-${found.role.toLowerCase()}-${found.uid}`;
      await addAuditLog('USER_LOGIN', 'Session', found.name, `Login berhasil (${found.role})`).catch((err) =>
        console.error('Audit log error:', err)
      );

      return res.json({
        success: true,
        user: sanitizeUser(found),
        token: authToken,
      });
    } catch (error) {
      console.error('Login error:', error);
      return res.status(500).json({
        success: false,
        error: 'Terjadi kendala pada database saat memproses login.',
      });
    }
  });

  /**
   * POST /api/auth/register
   * Public Guest Registration ONLY. Rejects/forbids any non-GUEST role parameter.
   */
  app.post('/api/auth/register', async (req, res: Response) => {
    const { name, email, phone, password, role } = req.body || {};

    if (role && role !== 'GUEST') {
      return res.status(403).json({
        success: false,
        error: 'Registrasi publik hanya diperuntukkan bagi akun Guest (Tamu). Role tidak dapat dipilih manual.',
      });
    }

    const cleanName = (name || '').trim();
    const cleanEmail = (email || '').trim().toLowerCase();
    const cleanPhone = (phone || '').trim();
    const cleanPassword = (password || '').trim();

    if (!cleanName || !cleanEmail || !cleanPhone || !cleanPassword) {
      return res.status(400).json({ success: false, error: 'Semua kolom wajib diisi dengan benar.' });
    }

    if (cleanPassword.length < 6) {
      return res.status(400).json({ success: false, error: 'Kata sandi minimal 6 karakter.' });
    }

    try {
      const existing = await findUserByEmail(cleanEmail);
      if (existing) {
        return res.status(409).json({
          success: false,
          error: 'Email sudah terdaftar. Silakan login ke akun Anda.',
        });
      }

      const newGuest = await createPasswordUser({
        uid: `usr-guest-${Date.now()}`,
        name: cleanName,
        email: cleanEmail,
        phone: cleanPhone,
        role: 'GUEST',
        passwordHash: hashPassword(cleanPassword),
      });

      await addAuditLog(
        'GUEST_REGISTERED',
        'User',
        cleanName,
        `Pendaftaran akun Guest berhasil untuk ${cleanEmail}`
      ).catch((err) => console.error('Audit log error:', err));

      const authToken = `mock-jwt-token-guest-${newGuest.uid}`;

      return res.status(201).json({
        success: true,
        user: sanitizeUser(newGuest),
        token: authToken,
      });
    } catch (error) {
      console.error('Register error:', error);
      return res.status(500).json({
        success: false,
        error: 'Terjadi kendala saat menyimpan pendaftaran akun.',
      });
    }
  });

  // =========================================================================
  // OWNER INVITATION ENDPOINTS
  // =========================================================================

  /**
   * GET /api/owner/invitations
   * List all invitations. Protected: OWNER only.
   */
  app.get('/api/owner/invitations', requireAuth, requireOwner, async (_req: AuthRequest, res: Response) => {
    try {
      const list = await listInvitations();
      return res.json({
        success: true,
        data: list,
      });
    } catch (error) {
      console.error('List invitations error:', error);
      return res.status(500).json({ error: 'Gagal mengambil daftar undangan Owner.' });
    }
  });

  /**
   * POST /api/owner/invitations
   * Create a new invitation. Protected: OWNER only.
   */
  app.post('/api/owner/invitations', requireAuth, requireOwner, async (req: AuthRequest, res: Response) => {
    const user = req.user!;
    const { email, expiresInHours = 24, notes } = req.body || {};

    const cleanEmail = (email || '').trim().toLowerCase();
    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    if (!emailRegex.test(cleanEmail)) {
      return res.status(400).json({ error: 'Format alamat email tidak valid.' });
    }

    try {
      const existingOwner = await findUserByEmail(cleanEmail);
      if (existingOwner && existingOwner.role === 'OWNER') {
        return res.status(400).json({ error: `Email ${cleanEmail} sudah terdaftar sebagai Owner di sistem.` });
      }

      const rawToken = crypto.randomBytes(32).toString('hex');
      const tokenHash = sha256(rawToken);

      const now = new Date();
      const parsedHours = Number(expiresInHours);
      const hours = Number.isFinite(parsedHours) && parsedHours >= 1 ? parsedHours : 24;
      const expiresAt = new Date(now.getTime() + hours * 60 * 60 * 1000);

      const newInvitation = await createInvitationRecord({
        id: `inv-${Date.now()}-${Math.random().toString(36).substring(2, 7)}`,
        email: cleanEmail,
        tokenHash,
        expiresAt,
        createdBy: user.uid,
        createdByName: user.name,
        notes: typeof notes === 'string' && notes.trim() ? notes.trim() : undefined,
        createdAt: now,
      });

      await addAuditLog(
        'OWNER_INVITATION_CREATED',
        'OwnerInvitation',
        user.name,
        `Undangan Owner diterbitkan untuk ${cleanEmail} (berlaku ${hours} jam). Token Hash: ${tokenHash.substring(0, 16)}...`
      ).catch((err) => console.error('Audit log error:', err));

      const reqOrigin = req.get('origin');
      const forwardedHost = req.get('x-forwarded-host');
      const hostHeader = forwardedHost || req.get('host') || `localhost:${PORT}`;
      const protocol = req.protocol === 'https' || req.get('x-forwarded-proto') === 'https' ? 'https' : 'http';
      const origin = reqOrigin && /^https?:\/\//.test(reqOrigin) ? reqOrigin : `${protocol}://${hostHeader}`;
      const inviteUrl = `${origin}/register/owner?token=${rawToken}&email=${encodeURIComponent(cleanEmail)}`;

      return res.status(201).json({
        success: true,
        message: 'Undangan berhasil dibuat.',
        invitation: newInvitation,
        rawToken,
        inviteUrl,
      });
    } catch (error) {
      console.error('Create invitation error:', error);
      return res.status(500).json({ error: 'Gagal membuat undangan Owner.' });
    }
  });

  /**
   * POST /api/owner/invitations/:id/revoke (and PATCH alias)
   * Revoke an invitation immediately. Protected: OWNER only.
   */
  const handleRevokeInvitation = async (req: AuthRequest, res: Response) => {
    const user = req.user!;
    const { id } = req.params;

    if (!id) {
      return res.status(400).json({ error: 'ID undangan tidak disertakan.' });
    }

    try {
      const found = await findInvitationById(id);
      if (!found) {
        return res.status(404).json({ error: 'Undangan tidak ditemukan dalam sistem.' });
      }

      if (found.status === 'ACCEPTED') {
        return res.status(409).json({ error: 'Tidak dapat mencabut undangan yang sudah digunakan.' });
      }

      const revoked = await revokeInvitationRecord(id);

      await addAuditLog(
        'OWNER_INVITATION_REVOKED',
        'OwnerInvitation',
        user.name,
        `Undangan Owner untuk ${found.email} (ID: ${found.id}) telah dicabut.`
      ).catch((err) => console.error('Audit log error:', err));

      return res.json({
        success: true,
        message: 'Undangan berhasil dicabut.',
        invitation: revoked,
      });
    } catch (error) {
      console.error('Revoke invitation error:', error);
      return res.status(500).json({ error: 'Gagal mencabut undangan Owner.' });
    }
  };

  app.post('/api/owner/invitations/:id/revoke', requireAuth, requireOwner, handleRevokeInvitation);
  app.patch('/api/owner/invitations/:id/revoke', requireAuth, requireOwner, handleRevokeInvitation);

  /**
   * GET /api/invitations/verify
   * Public endpoint to verify an invitation token before showing registration form.
   */
  app.get('/api/invitations/verify', async (req, res: Response) => {
    const rawToken = ((req.query.token as string) || '').trim();
    if (!rawToken) {
      return res.status(400).json({
        valid: false,
        code: 'MISSING_TOKEN',
        error: 'Token undangan tidak disertakan pada tautan.',
      });
    }

    try {
      const tokenHash = sha256(rawToken);
      const found = await findInvitationByTokenHash(tokenHash);

      if (!found) {
        return res.status(404).json({
          valid: false,
          code: 'INVALID',
          error: 'Token undangan tidak valid atau tidak terdaftar dalam sistem.',
        });
      }

      if (found.status === 'ACCEPTED') {
        return res.status(409).json({
          valid: false,
          code: 'ALREADY_USED',
          error: 'Token undangan ini sudah pernah digunakan untuk pendaftaran akun Owner.',
          invitation: { email: found.email, usedAt: found.usedAt },
        });
      }

      if (found.status === 'REVOKED') {
        return res.status(409).json({
          valid: false,
          code: 'REVOKED',
          error: 'Undangan ini telah dicabut oleh pengelola sistem Villaré.',
          invitation: { email: found.email, revokedAt: found.revokedAt },
        });
      }

      if (found.status === 'EXPIRED' || new Date(found.expiresAt).getTime() <= Date.now()) {
        return res.status(410).json({
          valid: false,
          code: 'EXPIRED',
          error: 'Masa berlaku undangan ini telah habis (kedaluwarsa). Silakan hubungi pengelola untuk undangan baru.',
          invitation: { email: found.email, expiresAt: found.expiresAt },
        });
      }

      return res.json({
        valid: true,
        code: 'VALID',
        invitation: {
          id: found.id,
          email: found.email,
          role: found.role || found.allowedRole || 'OWNER',
          expiresAt: found.expiresAt,
          notes: found.notes,
          createdByName: found.createdByName,
        },
      });
    } catch (error) {
      console.error('Verify invitation error:', error);
      return res.status(500).json({
        valid: false,
        code: 'SERVER_ERROR',
        error: 'Terjadi kendala saat memverifikasi undangan.',
      });
    }
  });

  /**
   * POST /api/invitations/accept
   * Atomic acceptance of invitation and Owner account creation.
   */
  app.post('/api/invitations/accept', async (req, res: Response) => {
    const { token, name, phone, password } = req.body || {};
    const rawToken = (token || '').trim();

    if (!rawToken) {
      return res.status(400).json({ error: 'Token undangan tidak disertakan.' });
    }

    const cleanName = (name || '').trim();
    const cleanPhone = (phone || '').trim();
    const cleanPassword = (password || '').trim();

    if (!cleanName || !cleanPhone || cleanPassword.length < 6) {
      return res.status(400).json({
        error: 'Semua kolom wajib diisi dengan benar dan kata sandi minimal 6 karakter.',
      });
    }

    try {
      const tokenHash = sha256(rawToken);
      const found = await findInvitationByTokenHash(tokenHash);

      if (!found) {
        return res.status(404).json({ error: 'Token undangan tidak valid atau tidak terdaftar.' });
      }

      if (found.status === 'ACCEPTED') {
        return res.status(409).json({ error: 'Undangan ini sudah pernah digunakan sebelumnya.' });
      }

      if (found.status === 'REVOKED') {
        return res.status(409).json({ error: 'Undangan ini telah dicabut oleh pengelola.' });
      }

      if (found.status === 'EXPIRED' || new Date(found.expiresAt).getTime() <= Date.now()) {
        return res.status(410).json({ error: 'Masa berlaku undangan ini telah habis (kedaluwarsa).' });
      }

      const existing = await findUserByEmail(found.email);
      if (existing && existing.role === 'OWNER') {
        return res.status(409).json({ error: 'Alamat email ini sudah memiliki akun Owner aktif.' });
      }

      const accepted = await markInvitationAccepted(found.id, new Date());
      if (!accepted) {
        return res.status(409).json({ error: 'Undangan ini sudah tidak tersedia atau telah digunakan.' });
      }

      const newOwner = await createPasswordUser({
        uid: `usr-owner-${Date.now()}`,
        name: cleanName,
        email: found.email,
        phone: cleanPhone,
        role: 'OWNER',
        passwordHash: hashPassword(cleanPassword),
        avatar: 'https://images.unsplash.com/photo-1534528741775-53994a69daeb?auto=format&fit=crop&w=400&q=80',
      });

      await addAuditLog(
        'OWNER_INVITATION_ACCEPTED',
        'User',
        cleanName,
        `Akun Owner baru berhasil dibuat dan diverifikasi untuk ${found.email}`
      ).catch((err) => console.error('Audit log error:', err));

      const authToken = `mock-jwt-token-owner-${newOwner.uid}`;
      return res.status(201).json({
        success: true,
        message: 'Akun Owner berhasil diaktifkan.',
        user: sanitizeUser(newOwner),
        token: authToken,
      });
    } catch (error) {
      console.error('Accept invitation error:', error);
      return res.status(500).json({ error: 'Gagal memproses aktivasi akun Owner.' });
    }
  });

  /**
   * GET /api/owner/dashboard
   */
  app.get('/api/owner/dashboard', requireAuth, requireOwner, (_req: AuthRequest, res: Response) => {
    res.json({
      authorized: true,
      role: 'OWNER',
      systemStats: {
        activeVillas: 8,
        totalUnits: 32,
        activeBookings: 14,
        monthlyRevenue: 142500000,
      },
    });
  });

  // =========================================================================
  // OWNER GUEST ACCOUNT & CREDENTIAL MANAGEMENT ENDPOINTS (OWNER ONLY)
  // =========================================================================

  /**
   * GET /api/owner/guests
   */
  app.get('/api/owner/guests', requireAuth, requireOwner, async (_req: AuthRequest, res: Response) => {
    try {
      const guests = await listGuestUsers();
      return res.json({
        success: true,
        data: guests.map(sanitizeUser),
      });
    } catch (error) {
      console.error('List guests error:', error);
      return res.status(500).json({ success: false, error: 'Gagal memuat daftar akun tamu.' });
    }
  });

  /**
   * PATCH /api/owner/guests/:id
   */
  app.patch('/api/owner/guests/:id', requireAuth, requireOwner, async (req: AuthRequest, res: Response) => {
    const ownerUser = req.user!;
    const { id } = req.params;
    const { name, email, phone, notes } = req.body || {};

    try {
      const guest = await findUserByUid(id);
      if (!guest) {
        return res.status(404).json({ success: false, error: 'Akun tamu tidak ditemukan.' });
      }

      if (guest.role !== 'GUEST') {
        return res.status(403).json({
          success: false,
          error: '403 Forbidden: Hanya akun dengan peran GUEST yang dapat dikelola melalui menu tamu.',
        });
      }

      const cleanName = typeof name === 'string' ? name.trim() : guest.name;
      const cleanEmail = typeof email === 'string' ? email.trim().toLowerCase() : guest.email;
      const cleanPhone = typeof phone === 'string' ? phone.trim() : guest.phone;
      const cleanNotes = typeof notes === 'string' ? notes.trim() : guest.notes || '';

      const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
      if (!cleanName || !emailRegex.test(cleanEmail) || !cleanPhone) {
        return res.status(400).json({
          success: false,
          error: 'Nama lengkap, email yang valid, dan nomor HP wajib diisi.',
        });
      }

      const duplicate = await findUserByEmail(cleanEmail);
      if (duplicate && duplicate.uid !== guest.uid) {
        return res.status(409).json({
          success: false,
          error: 'Alamat email sudah digunakan oleh akun lain.',
        });
      }

      const updated = await updateUserProfileByUid(guest.uid, {
        name: cleanName,
        email: cleanEmail,
        phone: cleanPhone,
        notes: cleanNotes,
      });

      await syncUserProfileToOperationalTables({
        uid: guest.uid,
        previousEmail: guest.email,
        name: cleanName,
        email: cleanEmail,
        phone: cleanPhone,
      });

      await addAuditLog(
        'OWNER_UPDATED_GUEST_PROFILE',
        `User #${id}`,
        ownerUser.name,
        `Memperbarui data kontak tamu ${cleanName} (${cleanEmail})`
      ).catch((err) => console.error('Audit log error:', err));

      return res.json({
        success: true,
        user: sanitizeUser(updated || guest),
      });
    } catch (error) {
      console.error('Update guest error:', error);
      return res.status(500).json({ success: false, error: 'Gagal memperbarui data akun tamu.' });
    }
  });

  /**
   * POST /api/owner/guests/:id/reset-password
   */
  app.post('/api/owner/guests/:id/reset-password', requireAuth, requireOwner, async (req: AuthRequest, res: Response) => {
    const ownerUser = req.user!;
    const { id } = req.params;
    const { newPassword } = req.body || {};

    const cleanPassword = typeof newPassword === 'string' ? newPassword.trim() : '';
    if (cleanPassword.length < 6 || cleanPassword.length > 128) {
      return res.status(400).json({
        success: false,
        error: 'Password sementara harus terdiri dari 6 hingga 128 karakter.',
      });
    }

    try {
      const guest = await findUserByUid(id);
      if (!guest) {
        return res.status(404).json({ success: false, error: 'Akun tamu tidak ditemukan.' });
      }

      if (guest.role !== 'GUEST') {
        return res.status(403).json({
          success: false,
          error: '403 Forbidden: Hanya password akun GUEST yang dapat di-reset melalui menu ini.',
        });
      }

      const updatedUser = await updateUserPasswordByUid(guest.uid, hashPassword(cleanPassword));

      await addAuditLog(
        'OWNER_RESET_GUEST_PASSWORD',
        `User #${id}`,
        ownerUser.name,
        `Menetapkan password sementara baru untuk tamu ${guest.name} (${guest.email})`
      ).catch((err) => console.error('Audit log error:', err));

      return res.json({
        success: true,
        message: 'Password sementara berhasil ditetapkan dan dienkripsi.',
        user: sanitizeUser(updatedUser || guest),
      });
    } catch (error) {
      console.error('Reset guest password error:', error);
      return res.status(500).json({ success: false, error: 'Gagal menetapkan password sementara.' });
    }
  });

  /**
   * DELETE /api/owner/guests/:id
   * Deletes a registered GUEST account (and/or booking-only guest operational records).
   */
  app.delete('/api/owner/guests/:id', requireAuth, requireOwner, async (req: AuthRequest, res: Response) => {
    const ownerUser = req.user!;
    const { id } = req.params;
    const rawEmail =
      typeof req.query.email === 'string'
        ? req.query.email
        : typeof req.body?.email === 'string'
        ? req.body.email
        : '';
    const cleanEmail = rawEmail.trim().toLowerCase();

    try {
      let targetUser = await findUserByUid(id);
      if (!targetUser && cleanEmail) {
        targetUser = await findUserByEmail(cleanEmail);
      }

      if (targetUser && targetUser.role !== 'GUEST') {
        return res.status(403).json({
          success: false,
          error: '403 Forbidden: Hanya akun dengan peran GUEST yang dapat dihapus melalui menu tamu.',
        });
      }

      let deletedUser = false;
      if (targetUser) {
        const removed = await deleteGuestUserByUid(targetUser.uid);
        deletedUser = Boolean(removed);
      }

      const deletedOps = await deleteGuestOperationalData({
        guestId: targetUser?.uid || id,
        email: targetUser?.email || cleanEmail || undefined,
        actorName: ownerUser.name,
      });

      const totalOpsDeleted =
        deletedOps.deletedBookings + deletedOps.deletedPayments + deletedOps.deletedReviews;

      if (!deletedUser && totalOpsDeleted === 0) {
        return res.status(404).json({
          success: false,
          error: 'Data tamu tidak ditemukan di database.',
        });
      }

      await addAuditLog(
        'OWNER_DELETED_GUEST',
        `Guest #${targetUser?.uid || id}`,
        ownerUser.name,
        `Menghapus data tamu ${targetUser?.name || cleanEmail || id} (akun: ${deletedUser ? 'ya' : 'tidak'}, ${deletedOps.deletedBookings} reservasi)`
      ).catch((err) => console.error('Audit log error:', err));

      return res.json({
        success: true,
        deletedUser,
        ...deletedOps,
      });
    } catch (error) {
      console.error('Delete guest error:', error);
      return res.status(500).json({ success: false, error: 'Gagal menghapus data tamu.' });
    }
  });

  // =========================================================================
  // AUTHENTICATED USER PROFILE & PASSWORD ENDPOINTS
  // =========================================================================

  /**
   * GET /api/users/me
   */
  app.get('/api/users/me', requireAuth, async (req: AuthRequest, res: Response) => {
    try {
      const found = await findUserByUid(req.user!.uid);
      if (!found) {
        return res.status(404).json({ success: false, error: 'User tidak ditemukan.' });
      }
      return res.json({ success: true, user: sanitizeUser(found) });
    } catch (error) {
      console.error('Get /api/users/me error:', error);
      return res.status(500).json({ success: false, error: 'Gagal memuat detail akun.' });
    }
  });

  /**
   * POST /api/users/me/change-password
   */
  app.post('/api/users/me/change-password', requireAuth, async (req: AuthRequest, res: Response) => {
    const user = req.user!;
    const { currentPassword, newPassword } = req.body || {};

    const cleanCurrent = typeof currentPassword === 'string' ? currentPassword.trim() : '';
    const cleanNew = typeof newPassword === 'string' ? newPassword.trim() : '';

    if (!cleanCurrent || !cleanNew) {
      return res.status(400).json({
        success: false,
        error: 'Password saat ini dan password baru wajib diisi.',
      });
    }

    if (cleanNew.length < 6 || cleanNew.length > 128) {
      return res.status(400).json({
        success: false,
        error: 'Password baru harus terdiri dari 6 hingga 128 karakter.',
      });
    }

    if (cleanNew === cleanCurrent) {
      return res.status(400).json({
        success: false,
        error: 'Password baru harus berbeda dari password saat ini.',
      });
    }

    try {
      const found = await findUserByUid(user.uid);
      if (!found) {
        return res.status(404).json({ success: false, error: 'Akun tidak ditemukan.' });
      }

      if (!verifyPassword(cleanCurrent, found)) {
        return res.status(401).json({
          success: false,
          error: 'Password saat ini tidak sesuai.',
        });
      }

      const updatedUser = await updateUserPasswordByUid(found.uid, hashPassword(cleanNew));

      await addAuditLog(
        'USER_CHANGED_PASSWORD',
        `User #${found.uid}`,
        found.name,
        `Memperbarui kata sandi akun (${found.role})`
      ).catch((err) => console.error('Audit log error:', err));

      return res.json({
        success: true,
        message: 'Kata sandi akun berhasil diperbarui dan dienkripsi.',
        user: sanitizeUser(updatedUser || found),
      });
    } catch (error) {
      console.error('Change password error:', error);
      return res.status(500).json({ success: false, error: 'Gagal memperbarui kata sandi.' });
    }
  });

  /**
   * PATCH /api/users/me
   */
  app.patch('/api/users/me', requireAuth, async (req: AuthRequest, res: Response) => {
    const user = req.user!;
    const body = req.body || {};

    try {
      if (typeof body.email === 'string') {
        const cleanEmail = body.email.trim().toLowerCase();
        const duplicate = await findUserByEmail(cleanEmail);
        if (duplicate && duplicate.uid !== user.uid) {
          return res.status(409).json({ error: 'Alamat email sudah digunakan oleh akun lain.' });
        }
      }

      let validatedAvatar: string | undefined = undefined;
      if (typeof body.avatar === 'string') {
        const cleanAvatar = body.avatar.trim();
        if (
          cleanAvatar === '' ||
          /^https?:\/\//i.test(cleanAvatar) ||
          cleanAvatar.startsWith('/images/') ||
          /^data:image\/(png|jpeg|jpg|webp);base64,/i.test(cleanAvatar)
        ) {
          validatedAvatar = cleanAvatar;
        } else {
          return res.status(400).json({ error: 'Format foto profil tidak valid.' });
        }
      }

      const updated = await updateUserProfileByUid(user.uid, {
        name: typeof body.name === 'string' ? body.name : undefined,
        email: typeof body.email === 'string' ? body.email : undefined,
        phone: typeof body.phone === 'string' ? body.phone : undefined,
        avatar: validatedAvatar,
      });

      if (!updated) {
        return res.status(404).json({ error: 'User tidak ditemukan.' });
      }

      await syncUserProfileToOperationalTables({
        uid: user.uid,
        previousEmail: user.email,
        name: typeof body.name === 'string' ? body.name : undefined,
        email: typeof body.email === 'string' ? body.email : undefined,
        phone: typeof body.phone === 'string' ? body.phone : undefined,
      });

      return res.json({ success: true, user: sanitizeUser(updated) });
    } catch (error) {
      console.error('Patch /api/users/me error:', error);
      return res.status(500).json({ error: 'Gagal memperbarui profil.' });
    }
  });

  /**
   * GET /api/audit-logs
   */
  app.get('/api/audit-logs', requireAuth, requireOwner, async (_req: AuthRequest, res: Response) => {
    try {
      const logs = await listAuditLogs(200);
      return res.json({ data: logs });
    } catch (error) {
      console.error('List audit logs error:', error);
      return res.status(500).json({ error: 'Gagal mengambil catatan audit.' });
    }
  });

  // =========================================================================
  // VILLA CATALOG, PROPERTIES, UNITS, BOOKINGS, PAYMENTS, REVIEWS & NOTIFS
  // =========================================================================

  /**
   * GET /api/catalog (Public)
   * Returns properties, units, reviews, and anonymized booked date ranges.
   */
  app.get('/api/catalog', async (_req, res: Response) => {
    try {
      const catalog = await getPublicCatalog();
      return res.json({ success: true, ...catalog });
    } catch (error) {
      console.error('Get /api/catalog error:', error);
      return res.status(500).json({ success: false, error: 'Gagal memuat katalog villa.' });
    }
  });

  /**
   * GET /api/operational-state (Authenticated)
   * Returns bookings, payments, notifications, auditLogs scoped to role (OWNER vs GUEST).
   */
  app.get('/api/operational-state', requireAuth, async (req: AuthRequest, res: Response) => {
    try {
      const state = await getOperationalStateForUser({
        uid: req.user!.uid,
        email: req.user!.email,
        role: req.user!.role,
      });
      return res.json({ success: true, ...state });
    } catch (error) {
      console.error('Get /api/operational-state error:', error);
      return res.status(500).json({ success: false, error: 'Gagal memuat data operasional.' });
    }
  });

  // Properties CRUD (OWNER ONLY)
  app.post('/api/properties', requireAuth, requireOwner, async (req: AuthRequest, res: Response) => {
    try {
      const created = await createPropertyRecord(req.body || {}, req.user!.name);
      return res.status(201).json({ success: true, property: created });
    } catch (error) {
      console.error('Create property error:', error);
      return res.status(500).json({ success: false, error: 'Gagal menambahkan properti.' });
    }
  });

  app.patch('/api/properties/:id', requireAuth, requireOwner, async (req: AuthRequest, res: Response) => {
    try {
      const updated = await updatePropertyRecord(req.params.id, req.body || {}, req.user!.name);
      if (!updated) return res.status(404).json({ success: false, error: 'Properti tidak ditemukan.' });
      return res.json({ success: true, property: updated });
    } catch (error) {
      console.error('Update property error:', error);
      return res.status(500).json({ success: false, error: 'Gagal memperbarui properti.' });
    }
  });

  app.delete('/api/properties/:id', requireAuth, requireOwner, async (req: AuthRequest, res: Response) => {
    try {
      const ok = await deletePropertyRecord(req.params.id, req.user!.name);
      if (!ok) return res.status(404).json({ success: false, error: 'Properti tidak ditemukan.' });
      return res.json({ success: true });
    } catch (error) {
      console.error('Delete property error:', error);
      return res.status(500).json({ success: false, error: 'Gagal menghapus properti.' });
    }
  });

  // Units CRUD (OWNER ONLY)
  app.post('/api/units', requireAuth, requireOwner, async (req: AuthRequest, res: Response) => {
    try {
      const created = await createUnitRecord(req.body || {}, req.user!.name);
      return res.status(201).json({ success: true, unit: created });
    } catch (error) {
      console.error('Create unit error:', error);
      return res.status(500).json({ success: false, error: 'Gagal menambahkan unit.' });
    }
  });

  app.patch('/api/units/:id', requireAuth, requireOwner, async (req: AuthRequest, res: Response) => {
    try {
      const updated = await updateUnitRecord(req.params.id, req.body || {}, req.user!.name);
      if (!updated) return res.status(404).json({ success: false, error: 'Unit tidak ditemukan.' });
      return res.json({ success: true, unit: updated });
    } catch (error) {
      console.error('Update unit error:', error);
      return res.status(500).json({ success: false, error: 'Gagal memperbarui unit.' });
    }
  });

  app.delete('/api/units/:id', requireAuth, requireOwner, async (req: AuthRequest, res: Response) => {
    try {
      const ok = await deleteUnitRecord(req.params.id, req.user!.name);
      if (!ok) return res.status(404).json({ success: false, error: 'Unit tidak ditemukan.' });
      return res.json({ success: true });
    } catch (error) {
      console.error('Delete unit error:', error);
      return res.status(500).json({ success: false, error: 'Gagal menghapus unit.' });
    }
  });

  // Bookings
  app.post('/api/bookings', requireAuth, async (req: AuthRequest, res: Response) => {
    try {
      const body = req.body || {};
      const actor = req.user!;
      const result = await createBookingRecord({
        id: typeof body.id === 'string' ? body.id : undefined,
        paymentId: typeof body.paymentId === 'string' ? body.paymentId : undefined,
        guestId: actor.role === 'OWNER' && typeof body.guestId === 'string' ? body.guestId : actor.uid,
        guestName: typeof body.guestName === 'string' && body.guestName.trim() ? body.guestName.trim() : actor.name,
        guestEmail: typeof body.guestEmail === 'string' && body.guestEmail.trim() ? body.guestEmail.trim() : actor.email,
        guestPhone: typeof body.guestPhone === 'string' ? body.guestPhone.trim() : actor.phone,
        propertyId: String(body.propertyId || ''),
        unitId: String(body.unitId || ''),
        checkIn: String(body.checkIn || ''),
        checkOut: String(body.checkOut || ''),
        numberOfGuests: Number(body.numberOfGuests || 1),
        notes: typeof body.notes === 'string' ? body.notes : undefined,
      });

      if (!result.success) {
        return res.status(400).json(result);
      }
      return res.status(201).json(result);
    } catch (error) {
      console.error('Create booking error:', error);
      return res.status(500).json({ success: false, error: 'Gagal membuat pemesanan.' });
    }
  });

  app.patch('/api/bookings/:id/status', requireAuth, requireOwner, async (req: AuthRequest, res: Response) => {
    try {
      const { status, actorName } = req.body || {};
      const updated = await updateBookingStatusRecord(
        req.params.id,
        status,
        actorName || req.user!.name
      );
      if (!updated) return res.status(404).json({ success: false, error: 'Booking tidak ditemukan.' });
      return res.json({ success: true, ...updated });
    } catch (error) {
      console.error('Update booking status error:', error);
      return res.status(500).json({ success: false, error: 'Gagal memperbarui status booking.' });
    }
  });

  app.post('/api/bookings/:id/cancel', requireAuth, async (req: AuthRequest, res: Response) => {
    try {
      const existing = await findBookingById(req.params.id);
      if (!existing) return res.status(404).json({ success: false, error: 'Booking tidak ditemukan.' });

      const actor = req.user!;
      const isOwner = actor.role === 'OWNER';
      const isCreator =
        existing.guestId === actor.uid ||
        existing.guestEmail.toLowerCase() === actor.email.toLowerCase();
      if (!isOwner && !isCreator) {
        return res.status(403).json({ success: false, error: 'Anda tidak berwenang membatalkan booking ini.' });
      }

      const updated = await cancelBookingRecord(req.params.id, req.body?.reason, actor.name);
      return res.json({ success: true, booking: updated });
    } catch (error) {
      console.error('Cancel booking error:', error);
      return res.status(500).json({ success: false, error: 'Gagal membatalkan booking.' });
    }
  });

  // Payments
  app.post('/api/payments', requireAuth, async (req: AuthRequest, res: Response) => {
    try {
      const { bookingId, method, provider, proofUrl } = req.body || {};
      const validMethods = ['QRIS', 'Bank Transfer', 'Virtual Account', 'E-Wallet'] as const;
      if (!validMethods.includes(method)) {
        return res.status(400).json({ success: false, error: 'Metode pembayaran tidak valid.' });
      }

      let validatedProofUrl: string | undefined = undefined;
      if (typeof proofUrl === 'string' && proofUrl.trim()) {
        const cleanProof = proofUrl.trim();
        if (
          /^https?:\/\//i.test(cleanProof) ||
          cleanProof.startsWith('/images/') ||
          /^data:image\/(png|jpeg|jpg|webp);base64,/i.test(cleanProof)
        ) {
          validatedProofUrl = cleanProof;
        } else {
          return res.status(400).json({
            success: false,
            error: 'Format foto bukti pembayaran tidak valid (gunakan JPG, PNG, atau WEBP).',
          });
        }
      }

      const existing = await findBookingById(String(bookingId || ''));
      if (!existing) return res.status(404).json({ success: false, error: 'Booking tidak ditemukan.' });

      const actor = req.user!;
      const isOwner = actor.role === 'OWNER';
      const isCreator =
        existing.guestId === actor.uid ||
        existing.guestEmail.toLowerCase() === actor.email.toLowerCase();
      if (!isOwner && !isCreator) {
        return res.status(403).json({ success: false, error: 'Anda tidak berwenang membayar booking ini.' });
      }

      const result = await submitPaymentRecord({
        bookingId: existing.id,
        method,
        provider: typeof provider === 'string' ? provider.slice(0, 80) : undefined,
        proofUrl: validatedProofUrl,
      });
      if (!result) return res.status(404).json({ success: false, error: 'Booking tidak ditemukan.' });
      return res.json({ success: true, ...result });
    } catch (error) {
      console.error('Submit payment error:', error);
      return res.status(500).json({ success: false, error: 'Gagal memproses pembayaran.' });
    }
  });

  app.post('/api/payments/:id/verify', requireAuth, requireOwner, async (req: AuthRequest, res: Response) => {
    try {
      const result = await verifyPaymentRecord(req.params.id, req.body?.actorName || req.user!.name);
      if (!result) return res.status(404).json({ success: false, error: 'Pembayaran tidak ditemukan.' });
      return res.json({ success: true, ...result });
    } catch (error) {
      console.error('Verify payment error:', error);
      return res.status(500).json({ success: false, error: 'Gagal memverifikasi pembayaran.' });
    }
  });

  app.post('/api/payments/:id/reject', requireAuth, requireOwner, async (req: AuthRequest, res: Response) => {
    try {
      const result = await rejectPaymentRecord(req.params.id, req.body?.reason, req.user!.name);
      if (!result) return res.status(404).json({ success: false, error: 'Pembayaran tidak ditemukan.' });
      return res.json({ success: true, ...result });
    } catch (error) {
      console.error('Reject payment error:', error);
      return res.status(500).json({ success: false, error: 'Gagal menolak pembayaran.' });
    }
  });

  // Reviews
  app.post('/api/reviews', requireAuth, async (req: AuthRequest, res: Response) => {
    try {
      const body = req.body || {};
      const actor = req.user!;
      const comment = String(body.comment || '').trim();
      const rating = Number(body.rating || 0);
      if (!comment || rating < 1 || rating > 5) {
        return res.status(400).json({ success: false, error: 'Rating (1-5) dan komentar wajib diisi.' });
      }

      const result = await createReviewRecord({
        id: typeof body.id === 'string' ? body.id : undefined,
        propertyId: String(body.propertyId || ''),
        propertyName: String(body.propertyName || ''),
        unitId: typeof body.unitId === 'string' ? body.unitId : undefined,
        unitName: typeof body.unitName === 'string' ? body.unitName : undefined,
        guestId: actor.uid,
        guestName: actor.name,
        guestAvatar: actor.avatar || undefined,
        rating,
        comment,
        bookingId: typeof body.bookingId === 'string' ? body.bookingId : undefined,
      });
      return res.status(201).json({ success: true, ...result });
    } catch (error) {
      console.error('Create review error:', error);
      return res.status(500).json({ success: false, error: 'Gagal menyimpan ulasan.' });
    }
  });

  // Notifications
  app.patch('/api/notifications/:id/read', requireAuth, async (req: AuthRequest, res: Response) => {
    try {
      const updated = await markNotificationReadRecord(req.params.id);
      if (!updated) return res.status(404).json({ success: false, error: 'Notifikasi tidak ditemukan.' });
      return res.json({ success: true, notification: updated });
    } catch (error) {
      console.error('Mark notification read error:', error);
      return res.status(500).json({ success: false, error: 'Gagal memperbarui notifikasi.' });
    }
  });

  // Mount Vite in dev mode
  if (process.env.NODE_ENV !== 'production') {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.resolve(__dirname, 'dist');
    if (fs.existsSync(distPath)) {
      app.use(express.static(distPath));
      app.use('/src/assets/images', express.static(path.join(distPath, 'images')));
      app.get('*', (_req, res) => {
        res.sendFile(path.join(distPath, 'index.html'));
      });
    }
  }

  return app;
}

createApp()
  .then((app) => {
    app.listen(PORT, '0.0.0.0', () => {
      console.log(`[Villaré Server] Running on http://0.0.0.0:${PORT}`);
    });
  })
  .catch((err) => {
    console.error('[Villaré Server] Failed to start:', err);
  });
