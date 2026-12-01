import { test, describe, before, beforeEach } from 'node:test';
import assert from 'node:assert/strict';
import crypto from 'node:crypto';

// Test targets
function sha256(text: string): string {
  return crypto.createHash('sha256').update(text.trim()).digest('hex');
}

interface TestInvitation {
  id: string;
  email: string;
  token_hash: string;
  role: 'OWNER';
  status: 'PENDING' | 'ACCEPTED' | 'REVOKED' | 'EXPIRED';
  created_at: string;
  expires_at: string;
  created_by: string;
  used_at?: string;
  revoked_at?: string;
}

// In-memory atomic store simulating backend repository
class MockInvitationStore {
  private invitations: TestInvitation[] = [];
  private users: Array<{ id: string; email: string; role: string }> = [
    { id: 'usr-001', email: 'owner@example.com', role: 'OWNER' },
    { id: 'usr-002', email: 'guest@example.com', role: 'GUEST' },
  ];

  reset() {
    this.invitations = [];
    this.users = [
      { id: 'usr-001', email: 'owner@example.com', role: 'OWNER' },
      { id: 'usr-002', email: 'guest@example.com', role: 'GUEST' },
    ];
  }

  createInvitation(callerRole: string, email: string, ttlHours: number = 24, now: Date = new Date()) {
    if (callerRole !== 'OWNER') {
      throw new Error('403 Forbidden: Hanya akun OWNER yang berwenang.');
    }

    const cleanEmail = email.trim().toLowerCase();
    const rawToken = crypto.randomBytes(32).toString('hex');
    const tokenHash = sha256(rawToken);

    const createdAt = now.toISOString();
    const expiresAt = new Date(now.getTime() + ttlHours * 3600 * 1000).toISOString();

    const inv: TestInvitation = {
      id: `inv-${Date.now()}-${Math.random().toString(36).substring(2, 6)}`,
      email: cleanEmail,
      token_hash: tokenHash,
      role: 'OWNER',
      status: 'PENDING',
      created_at: createdAt,
      expires_at: expiresAt,
      created_by: 'usr-001',
    };

    this.invitations.unshift(inv);
    return { inv, rawToken };
  }

  verifyToken(rawToken: string, now: Date = new Date()) {
    const tokenHash = sha256(rawToken);
    const found = this.invitations.find((i) => i.token_hash === tokenHash);

    if (!found) {
      return { valid: false, code: 'INVALID', error: 'Token tidak valid' };
    }

    if (found.status === 'ACCEPTED') {
      return { valid: false, code: 'ALREADY_USED', error: 'Token sudah digunakan' };
    }

    if (found.status === 'REVOKED') {
      return { valid: false, code: 'REVOKED', error: 'Undangan telah dicabut' };
    }

    const expTime = new Date(found.expires_at).getTime();
    if (expTime <= now.getTime()) {
      found.status = 'EXPIRED';
      return { valid: false, code: 'EXPIRED', error: 'Undangan telah kedaluwarsa' };
    }

    return { valid: true, code: 'VALID', invitation: found };
  }

  revokeInvitation(callerRole: string, id: string, now: Date = new Date()) {
    if (callerRole !== 'OWNER') {
      throw new Error('403 Forbidden');
    }

    const found = this.invitations.find((i) => i.id === id);
    if (!found) {
      throw new Error('404 Not Found');
    }

    if (found.status === 'ACCEPTED') {
      throw new Error('409 Cannot revoke already used invitation');
    }

    found.status = 'REVOKED';
    found.revoked_at = now.toISOString();
    return found;
  }

  acceptInvitation(rawToken: string, name: string, now: Date = new Date()) {
    const verification = this.verifyToken(rawToken, now);
    if (!verification.valid || !verification.invitation) {
      throw new Error(verification.error);
    }

    const inv = verification.invitation;
    // Atomic check
    if (inv.status !== 'PENDING') {
      throw new Error('Status conflict');
    }

    inv.status = 'ACCEPTED';
    inv.used_at = now.toISOString();

    const newUser = {
      id: `usr-${Date.now()}`,
      email: inv.email,
      role: 'OWNER',
    };
    this.users.push(newUser);
    return { user: newUser, invitation: inv };
  }
}

describe('Owner Invitation System - Reliability & Security Tests', () => {
  const store = new MockInvitationStore();

  beforeEach(() => {
    store.reset();
  });

  describe('A. Invitation Creation', () => {
    test('Owner utama dapat membuat undangan dengan TTL yang benar', () => {
      const now = new Date('2026-10-14T10:00:00.000Z');
      const { inv, rawToken } = store.createInvitation('OWNER', 'partner@example.com', 24, now);

      assert.ok(inv.id);
      assert.equal(inv.email, 'partner@example.com');
      assert.equal(inv.status, 'PENDING');
      assert.equal(inv.role, 'OWNER');

      // Verify ISO-8601 UTC timestamp format
      assert.equal(inv.created_at, '2026-10-14T10:00:00.000Z');
      assert.equal(inv.expires_at, '2026-10-15T10:00:00.000Z');

      // expires_at must be strictly greater than created_at
      const createdMs = new Date(inv.created_at).getTime();
      const expiresMs = new Date(inv.expires_at).getTime();
      assert.ok(expiresMs > createdMs, 'expires_at must be after created_at');
      assert.equal(expiresMs - createdMs, 24 * 3600 * 1000, 'TTL must equal configured 24 hours');

      // Token hash must match SHA-256 of rawToken
      assert.equal(inv.token_hash, sha256(rawToken));
    });

    test('Non-owner (Guest) dilarang membuat undangan Owner (403 Forbidden)', () => {
      assert.throws(() => {
        store.createInvitation('GUEST', 'victim@example.com');
      }, /403 Forbidden/);
    });
  });

  describe('B. Expiration Handling & Timezone Consistency', () => {
    test('Undangan yang baru dibuat TIDAK langsung dianggap expired', () => {
      const createdTime = new Date('2026-10-14T12:00:00.000Z');
      const { rawToken } = store.createInvitation('OWNER', 'newowner@example.com', 24, createdTime);

      // Verify immediately after creation
      const checkNow = new Date('2026-10-14T12:00:01.000Z');
      const res = store.verifyToken(rawToken, checkNow);

      assert.equal(res.valid, true, 'Undangan baru harus valid, bukan expired');
      assert.equal(res.code, 'VALID');
    });

    test('Undangan masih valid tepat sebelum batas waktu kedaluwarsa', () => {
      const createdTime = new Date('2026-10-14T12:00:00.000Z');
      const { rawToken } = store.createInvitation('OWNER', 'newowner@example.com', 24, createdTime);

      // Check 23 hours and 59 minutes later
      const justBefore = new Date('2026-10-15T11:59:00.000Z');
      const res = store.verifyToken(rawToken, justBefore);

      assert.equal(res.valid, true);
      assert.equal(res.code, 'VALID');
    });

    test('Undangan ditolak tepat pada atau setelah batas waktu kedaluwarsa', () => {
      const createdTime = new Date('2026-10-14T12:00:00.000Z');
      const { rawToken } = store.createInvitation('OWNER', 'newowner@example.com', 24, createdTime);

      // Check exactly 24 hours later
      const atExpiry = new Date('2026-10-15T12:00:00.000Z');
      const res1 = store.verifyToken(rawToken, atExpiry);
      assert.equal(res1.valid, false);
      assert.equal(res1.code, 'EXPIRED');

      // Check 25 hours later
      const afterExpiry = new Date('2026-10-15T13:00:00.000Z');
      const res2 = store.verifyToken(rawToken, afterExpiry);
      assert.equal(res2.valid, false);
      assert.equal(res2.code, 'EXPIRED');
    });

    test('Token yang tidak valid dilaporkan sebagai INVALID, bukan EXPIRED', () => {
      const res = store.verifyToken('invalid-nonexistent-token-123456');
      assert.equal(res.valid, false);
      assert.equal(res.code, 'INVALID');
    });
  });

  describe('C. Revocation Behavior', () => {
    test('Owner utama dapat mencabut undangan yang masih aktif', () => {
      const { inv, rawToken } = store.createInvitation('OWNER', 'revokeme@example.com');
      assert.equal(inv.status, 'PENDING');

      const revoked = store.revokeInvitation('OWNER', inv.id);
      assert.equal(revoked.status, 'REVOKED');
      assert.ok(revoked.revoked_at);

      // Verify token is rejected immediately after revocation
      const res = store.verifyToken(rawToken);
      assert.equal(res.valid, false);
      assert.equal(res.code, 'REVOKED');
    });

    test('Guest tidak dapat mencabut undangan (403 Forbidden)', () => {
      const { inv } = store.createInvitation('OWNER', 'partner@example.com');
      assert.throws(() => {
        store.revokeInvitation('GUEST', inv.id);
      }, /403 Forbidden/);
    });

    test('Undangan yang sudah digunakan tidak dapat dicabut', () => {
      const { inv, rawToken } = store.createInvitation('OWNER', 'used@example.com');
      store.acceptInvitation(rawToken, 'Owner User');

      assert.throws(() => {
        store.revokeInvitation('OWNER', inv.id);
      }, /Cannot revoke already used/);
    });
  });

  describe('D. Atomic Acceptance', () => {
    test('Undangan yang valid dapat diterima satu kali dan menghasilkan akun OWNER', () => {
      const { inv, rawToken } = store.createInvitation('OWNER', 'validpartner@example.com');
      const result = store.acceptInvitation(rawToken, 'Mitra Villa Megamendung');

      assert.equal(result.user.role, 'OWNER');
      assert.equal(result.user.email, 'validpartner@example.com');
      assert.equal(inv.status, 'ACCEPTED');
      assert.ok(inv.used_at);

      // Re-verification must fail with ALREADY_USED
      const checkAgain = store.verifyToken(rawToken);
      assert.equal(checkAgain.valid, false);
      assert.equal(checkAgain.code, 'ALREADY_USED');
    });

    test('Undangan yang sama tidak dapat digunakan dua kali', () => {
      const { rawToken } = store.createInvitation('OWNER', 'singleuse@example.com');
      store.acceptInvitation(rawToken, 'First Call');

      assert.throws(() => {
        store.acceptInvitation(rawToken, 'Second Call');
      }, /Token sudah digunakan/);
    });

    test('Undangan yang telah dicabut tidak dapat diterima', () => {
      const { inv, rawToken } = store.createInvitation('OWNER', 'willrevoke@example.com');
      store.revokeInvitation('OWNER', inv.id);

      assert.throws(() => {
        store.acceptInvitation(rawToken, 'Rejected Partner');
      }, /Undangan telah dicabut/);
    });

    test('Undangan yang telah kedaluwarsa tidak dapat diterima', () => {
      const createdTime = new Date('2026-10-14T00:00:00.000Z');
      const { rawToken } = store.createInvitation('OWNER', 'willexpire@example.com', 24, createdTime);

      const lateNow = new Date('2026-10-15T01:00:00.000Z');
      assert.throws(() => {
        store.acceptInvitation(rawToken, 'Late Partner', lateNow);
      }, /Undangan telah kedaluwarsa/);
    });
  });
});
