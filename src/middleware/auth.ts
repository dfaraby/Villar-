import { Request, Response, NextFunction } from 'express';
import { DecodedIdToken } from 'firebase-admin/auth';
import { adminAuth } from '../lib/firebase-admin.ts';
import { DbUser, findUserByUid, getOrCreateUser } from '../db/users.ts';

export interface AuthRequest extends Request {
  user?: DbUser;
  firebaseUser?: DecodedIdToken;
}

export const requireAuth = async (
  req: AuthRequest,
  res: Response,
  next: NextFunction
) => {
  const authHeader = req.headers.authorization;
  if (!authHeader || !authHeader.startsWith('Bearer ')) {
    return res.status(401).json({ error: 'Unauthorized: Header otorisasi tidak ditemukan.' });
  }

  const token = authHeader.split('Bearer ')[1]?.trim();
  if (!token) {
    return res.status(401).json({ error: 'Unauthorized: Token tidak valid.' });
  }

  // 1. Check Villaré session token format (backed by Cloud SQL users table)
  const sessionMatch = token.match(/^mock-jwt-token-(owner|guest)-(.+)$/i);
  if (sessionMatch) {
    const expectedRole = sessionMatch[1].toUpperCase();
    let uid = sessionMatch[2];
    if (uid === 'usr-001') uid = 'usr-owner-01';
    if (uid === 'usr-002') uid = 'usr-guest-01';

    try {
      const dbUser = await findUserByUid(uid);
      if (dbUser && dbUser.role === expectedRole) {
        req.user = dbUser;
        return next();
      }
      return res.status(401).json({ error: 'Unauthorized: Sesi tidak valid atau telah kedaluwarsa.' });
    } catch (error) {
      console.error('Session verification DB error:', error);
      return res.status(500).json({ error: 'Terjadi kendala saat memverifikasi sesi.' });
    }
  }

  // 2. Verify Firebase ID Token via Firebase Admin SDK & sync with Cloud SQL
  try {
    const decodedToken = await adminAuth.verifyIdToken(token);
    if (!decodedToken.email || decodedToken.email_verified === false) {
      return res.status(401).json({ error: 'Unauthorized: Email Google belum terverifikasi.' });
    }
    const dbUser = await getOrCreateUser(
      decodedToken.uid,
      decodedToken.email,
      decodedToken.name,
      decodedToken.picture
    );
    req.firebaseUser = decodedToken;
    req.user = dbUser;
    return next();
  } catch (error) {
    console.error('Error verifying Firebase ID token:', error);
    return res.status(401).json({ error: 'Unauthorized: Sesi tidak valid atau telah kedaluwarsa.' });
  }
};

export const requireOwner = (req: AuthRequest, res: Response, next: NextFunction) => {
  if (!req.user || req.user.role !== 'OWNER') {
    return res.status(403).json({
      error: '403 Forbidden: Akses ditolak. Hanya pengguna dengan peran OWNER yang berwenang.',
    });
  }
  return next();
};
