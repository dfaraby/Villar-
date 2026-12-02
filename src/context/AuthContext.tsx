import React, { createContext, useContext, useState, useEffect, useCallback, useRef } from 'react';
import { signInWithPopup, signOut, onAuthStateChanged } from 'firebase/auth';
import { auth, googleAuthProvider } from '../lib/firebase.ts';
import { User, Role, OwnerInvitation } from '../types';
import { INITIAL_USERS } from '../data/mockData';
import {
  getStoredAccounts,
  saveStoredAccounts,
  StoredAccount,
  getStoredInvitations,
  createOwnerInvitation,
  revokeOwnerInvitation,
  verifyInvitationToken,
  acceptOwnerInvitation,
  addAuditLog,
  VerificationCode,
} from '../services/invitationService';

interface AuthContextType {
  user: User | null;
  role: Role | null;
  token: string | null;
  isAuthenticated: boolean;
  hasRole: (requiredRole: Role) => boolean;
  login: (email: string, password: string, selectedRole?: Role) => Promise<{ success: boolean; error?: string; user?: User }>;
  loginWithGoogle: (selectedRole?: Role) => Promise<{ success: boolean; error?: string; user?: User }>;
  /**
   * Public Guest registration. Role is IMMUTABLY enforced as 'GUEST'.
   * Any client-side attempt to specify a different role is strictly ignored/prevented.
   */
  registerGuest: (name: string, email: string, phone: string, password: string) => Promise<{ success: boolean; error?: string; user?: User }>;
  register: (name: string, email: string, phone: string, password: string, requestedRole?: Role) => Promise<{ success: boolean; error?: string; user?: User }>;
  /**
   * Secure Owner registration via authorized invitation token only.
   */
  registerOwnerWithInvitation: (rawToken: string, name: string, phone: string, password: string) => Promise<{ success: boolean; error?: string; user?: User }>;
  logout: () => void;
  updateProfile: (data: Partial<User>) => void;
  createInvitation: (email: string, expiresInHours?: number, notes?: string) => Promise<{ success: boolean; invitation?: OwnerInvitation; rawToken?: string; inviteUrl?: string; error?: string }>;
  revokeInvitation: (invitationId: string) => Promise<{ success: boolean; error?: string }>;
  getInvitations: () => OwnerInvitation[];
  verifyInvitationToken: (token: string) => Promise<{ valid: boolean; code: VerificationCode; invitation?: OwnerInvitation; error?: string }>;
  refreshAuthToken: () => Promise<string | null>;
}

const AuthContext = createContext<AuthContextType | undefined>(undefined);

const SEED_ACCOUNTS: StoredAccount[] = [
  {
    user: INITIAL_USERS[0], // Bramantyo Danuartha (OWNER)
    password: 'Owner123!',
  },
  {
    user: INITIAL_USERS[1], // Anindya Larasati (GUEST)
    password: 'Guest123!',
  },
];

const ensureSeededAccounts = (): StoredAccount[] => {
  const current = getStoredAccounts();
  if (current.length === 0) {
    saveStoredAccounts(SEED_ACCOUNTS);
    return SEED_ACCOUNTS;
  }
  const hasOwner = current.some((a) => a.user.role === 'OWNER');
  if (!hasOwner) {
    const updated = [SEED_ACCOUNTS[0], ...current];
    saveStoredAccounts(updated);
    return updated;
  }
  return current;
};

const safeStorageSet = (key: string, value: string) => {
  try {
    localStorage.setItem(key, value);
  } catch {
    // Ignore storage quota or private-mode access errors
  }
};

const safeStorageRemove = (key: string) => {
  try {
    localStorage.removeItem(key);
  } catch {
    // Ignore storage access errors
  }
};

const sanitizeClientUser = (raw: unknown): User | null => {
  if (!raw || typeof raw !== 'object') return null;
  const obj = raw as Record<string, unknown>;
  const id = typeof obj.id === 'string' && obj.id.trim() ? obj.id.trim() : '';
  const roleRaw = typeof obj.role === 'string' ? obj.role.trim().toUpperCase() : '';
  if (!id || (roleRaw !== 'OWNER' && roleRaw !== 'GUEST')) return null;

  const email = typeof obj.email === 'string' ? obj.email.trim().toLowerCase() : '';
  const fallbackName = email ? email.split('@')[0] : roleRaw === 'OWNER' ? 'Owner Villaré' : 'Tamu Villaré';
  const name = typeof obj.name === 'string' && obj.name.trim() ? obj.name.trim() : fallbackName;
  const phone = typeof obj.phone === 'string' ? obj.phone.trim() : '';
  const avatar = typeof obj.avatar === 'string' && obj.avatar.trim() ? obj.avatar.trim() : undefined;

  return {
    id,
    name,
    email,
    phone,
    role: roleRaw as Role,
    avatar,
    createdAt: typeof obj.createdAt === 'string' && obj.createdAt.trim() ? obj.createdAt : new Date().toISOString(),
    passwordUpdatedAt:
      typeof obj.passwordUpdatedAt === 'string' && obj.passwordUpdatedAt.trim()
        ? obj.passwordUpdatedAt
        : undefined,
  };
};

export const AuthProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [user, setUser] = useState<User | null>(() => {
    const saved = localStorage.getItem('villare_user');
    if (saved) {
      try {
        const parsed = JSON.parse(saved);
        const sanitized = sanitizeClientUser(parsed);
        if (sanitized) return sanitized;
        safeStorageRemove('villare_user');
        safeStorageRemove('villare_auth_token');
        return null;
      } catch {
        safeStorageRemove('villare_user');
        safeStorageRemove('villare_auth_token');
        return null;
      }
    }
    return null;
  });

  // Firebase ID tokens are stored ONLY in memory (never in localStorage).
  const [token, setToken] = useState<string | null>(() => {
    return localStorage.getItem('villare_auth_token') || null;
  });
  const [isFirebaseSession, setIsFirebaseSession] = useState<boolean>(() => {
    return localStorage.getItem('villare_auth_provider') === 'firebase';
  });

  // Ensure accounts are seeded in local fallback storage on mount
  useEffect(() => {
    ensureSeededAccounts();
  }, []);

  const refreshAuthToken = useCallback(async (): Promise<string | null> => {
    if (auth.currentUser) {
      try {
        const freshToken = await auth.currentUser.getIdToken(true);
        setIsFirebaseSession(true);
        localStorage.setItem('villare_auth_provider', 'firebase');
        localStorage.removeItem('villare_auth_token');
        setToken(freshToken);
        return freshToken;
      } catch {
        return null;
      }
    }
    return token;
  }, [token]);

  // Keep in-memory Firebase ID token refreshed if a Firebase Auth user is active
  useEffect(() => {
    const unsubscribe = onAuthStateChanged(auth, async (fbUser) => {
      if (fbUser && (localStorage.getItem('villare_auth_provider') === 'firebase' || !localStorage.getItem('villare_auth_token'))) {
        try {
          const idToken = await fbUser.getIdToken();
          setIsFirebaseSession(true);
          localStorage.setItem('villare_auth_provider', 'firebase');
          localStorage.removeItem('villare_auth_token');
          setToken(idToken);
        } catch {
          // ignore
        }
      }
    });
    return () => unsubscribe();
  }, []);

  // Proactively refresh Firebase ID token every 45 minutes while active
  useEffect(() => {
    if (!isFirebaseSession) return;
    const refreshId = window.setInterval(() => {
      if (auth.currentUser) {
        void refreshAuthToken();
      }
    }, 45 * 60 * 1000);
    return () => window.clearInterval(refreshId);
  }, [isFirebaseSession, refreshAuthToken]);

  const hydratedTokenRef = useRef<string | null>(null);

  // Sync storage whenever user changes (never persist Firebase ID token in localStorage)
  useEffect(() => {
    if (user) {
      safeStorageSet('villare_user', JSON.stringify(user));
      if (!isFirebaseSession) {
        const generatedToken = `mock-jwt-token-${user.role.toLowerCase()}-${user.id}`;
        setToken(generatedToken);
        safeStorageSet('villare_auth_token', generatedToken);
        safeStorageSet('villare_auth_provider', 'password');
      } else {
        safeStorageSet('villare_auth_provider', 'firebase');
        safeStorageRemove('villare_auth_token');
      }
    } else {
      hydratedTokenRef.current = null;
      safeStorageRemove('villare_user');
      safeStorageRemove('villare_auth_token');
      safeStorageRemove('villare_auth_provider');
      safeStorageRemove('villare_temp_cache');
      setToken(null);
    }
  }, [user, isFirebaseSession]);

  // Hydrate latest profile (including name & avatar) from Cloud SQL when session token is active
  const syncUserFromServer = useCallback(async () => {
    if (!token) return;
    try {
      let activeToken = token;
      let res = await fetch('/api/users/me', {
        cache: 'no-store',
        headers: {
          Authorization: `Bearer ${activeToken}`,
          Accept: 'application/json',
          'Cache-Control': 'no-cache',
        },
      });
      if (res.status === 401 && auth.currentUser) {
        const refreshed = await refreshAuthToken();
        if (refreshed) {
          activeToken = refreshed;
          res = await fetch('/api/users/me', {
            cache: 'no-store',
            headers: {
              Authorization: `Bearer ${activeToken}`,
              Accept: 'application/json',
              'Cache-Control': 'no-cache',
            },
          });
        }
      }
      const ct = res.headers.get('content-type') || '';
      if (!res.ok || !ct.includes('application/json')) return;
      const json = await res.json().catch(() => null);
      if (!json?.success || !json.user) return;
      setUser((prev) => {
        if (!prev) return prev;
        const merged = sanitizeClientUser({ ...prev, ...json.user, role: prev.role });
        if (!merged) return prev;
        if (
          prev.name === merged.name &&
          prev.email === merged.email &&
          prev.phone === merged.phone &&
          prev.avatar === merged.avatar &&
          prev.passwordUpdatedAt === merged.passwordUpdatedAt
        ) {
          return prev;
        }
        return merged;
      });
    } catch {
      // Keep cached user if server unreachable
    }
  }, [token, refreshAuthToken]);

  useEffect(() => {
    if (!token || !user) return;
    if (hydratedTokenRef.current !== token) {
      hydratedTokenRef.current = token;
      void syncUserFromServer();
    }
  }, [token, user, syncUserFromServer]);

  useEffect(() => {
    if (!token) return;
    const handleFocusOrVisibility = () => {
      if (document.visibilityState === 'visible') {
        void syncUserFromServer();
      }
    };
    window.addEventListener('focus', handleFocusOrVisibility);
    document.addEventListener('visibilitychange', handleFocusOrVisibility);
    const intervalId = window.setInterval(() => {
      if (document.visibilityState === 'visible') {
        void syncUserFromServer();
      }
    }, 20000);

    return () => {
      window.removeEventListener('focus', handleFocusOrVisibility);
      document.removeEventListener('visibilitychange', handleFocusOrVisibility);
      window.clearInterval(intervalId);
    };
  }, [token, syncUserFromServer]);

  const hasRole = useCallback((requiredRole: Role): boolean => {
    return !!user && user.role === requiredRole;
  }, [user]);

  const loginWithGoogle = async (selectedRole?: Role) => {
    localStorage.removeItem('villare_user');
    localStorage.removeItem('villare_auth_token');
    localStorage.removeItem('villare_temp_cache');

    try {
      const result = await signInWithPopup(auth, googleAuthProvider);
      const idToken = await result.user.getIdToken();

      const res = await fetch('/api/auth/firebase', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${idToken}`,
        },
        body: JSON.stringify({ selectedRole }),
      });

      const json = await res.json().catch(() => ({}));
      if (res.ok && json.success && json.user) {
        const cleanUser = sanitizeClientUser(json.user);
        if (cleanUser) {
          safeStorageSet('villare_auth_provider', 'firebase');
          safeStorageRemove('villare_auth_token');
          setIsFirebaseSession(true);
          setToken(idToken);
          setUser(cleanUser);
          return { success: true, user: cleanUser };
        }
      }

      await signOut(auth).catch(() => {});
      setIsFirebaseSession(false);
      setToken(null);
      return {
        success: false,
        error: json.error || 'Autentikasi Google gagal.',
      };
    } catch (error: any) {
      const code = error?.code || '';
      if (code === 'auth/popup-closed-by-user' || code === 'auth/cancelled-popup-request') {
        return { success: false, error: 'Login Google dibatalkan.' };
      }
      return {
        success: false,
        error: 'Gagal terhubung ke Google Sign-In. Silakan coba kembali.',
      };
    }
  };

  const login = async (email: string, password: string, selectedRole?: Role) => {
    localStorage.removeItem('villare_user');
    localStorage.removeItem('villare_auth_token');
    localStorage.removeItem('villare_temp_cache');
    setIsFirebaseSession(false);
    signOut(auth).catch(() => {});

    const cleanEmail = email.trim().toLowerCase();
    const cleanPassword = password.trim();

    if (!cleanEmail || !cleanPassword) {
      return { success: false, error: 'Silakan isi email dan kata sandi.' };
    }

    try {
      const res = await fetch('/api/auth/login', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          email: cleanEmail,
          password: cleanPassword,
          selectedRole,
        }),
      });
      const json = await res.json().catch(() => ({}));
      if (res.ok && json.success && json.user) {
        const cleanUser = sanitizeClientUser(json.user);
        if (cleanUser) {
          const accounts = ensureSeededAccounts();
          const idx = accounts.findIndex((a) => (a.user.email || '').toLowerCase() === cleanEmail);
          if (idx !== -1) {
            accounts[idx] = { user: cleanUser, password: cleanPassword };
          } else {
            accounts.push({ user: cleanUser, password: cleanPassword });
          }
          saveStoredAccounts(accounts);
          setIsFirebaseSession(false);
          setUser(cleanUser);
          return { success: true, user: cleanUser };
        }
      } else if (json.error) {
        return { success: false, error: json.error };
      }
    } catch {
      // Network fallback to localStorage
    }

    const accounts = ensureSeededAccounts();
    const found = accounts.find((a) => a.user.email.toLowerCase() === cleanEmail);

    if (!found) {
      return {
        success: false,
        error: 'Akun dengan email tersebut belum terdaftar. Silakan lakukan pendaftaran terlebih dahulu.',
      };
    }

    if (found.password !== cleanPassword) {
      return {
        success: false,
        error: 'Kata sandi tidak sesuai. Silakan periksa kembali kata sandi Anda.',
      };
    }

    if (selectedRole && found.user.role !== selectedRole) {
      return {
        success: false,
        error: `Akun ini terdaftar sebagai ${found.user.role === 'OWNER' ? 'Owner (Pemilik)' : 'Guest (Tamu)'}. Silakan pilih tab peran yang sesuai.`,
      };
    }

    setIsFirebaseSession(false);
    setUser(found.user);
    addAuditLog('USER_LOGIN', 'Session', found.user.name, `Login berhasil (${found.user.role})`);
    return { success: true, user: found.user };
  };

  /**
   * Public Guest Registration:
   * STRICT POLICY: Public registration can NEVER register an OWNER or ADMIN.
   * Role is IMMUTABLY assigned as 'GUEST' on the backend/service layer.
   */
  const registerGuest = async (
    name: string,
    email: string,
    phone: string,
    password: string
  ) => {
    localStorage.removeItem('villare_user');
    localStorage.removeItem('villare_auth_token');
    localStorage.removeItem('villare_temp_cache');
    setIsFirebaseSession(false);
    signOut(auth).catch(() => {});

    const cleanEmail = email.trim().toLowerCase();
    const cleanName = name.trim();
    const cleanPhone = phone.trim();
    const cleanPassword = password.trim();

    if (!cleanName || !cleanEmail || !cleanPhone || !cleanPassword) {
      return { success: false, error: 'Semua kolom wajib diisi dengan benar.' };
    }

    if (cleanPassword.length < 6) {
      return { success: false, error: 'Kata sandi minimal 6 karakter.' };
    }

    try {
      const res = await fetch('/api/auth/register', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          name: cleanName,
          email: cleanEmail,
          phone: cleanPhone,
          password: cleanPassword,
        }),
      });
      const json = await res.json().catch(() => ({}));
      if (res.ok && json.success && json.user) {
        const cleanUser = sanitizeClientUser(json.user);
        if (cleanUser) {
          const accounts = ensureSeededAccounts();
          const updatedAccounts = [
            ...accounts.filter((a) => (a.user.email || '').toLowerCase() !== cleanEmail),
            { user: cleanUser, password: cleanPassword },
          ];
          saveStoredAccounts(updatedAccounts);
          setIsFirebaseSession(false);
          setUser(cleanUser);
          return { success: true, user: cleanUser };
        }
      } else if (json.error) {
        return { success: false, error: json.error };
      }
    } catch {
      // Network fallback to localStorage
    }

    const accounts = ensureSeededAccounts();
    const existing = accounts.find((a) => a.user.email.toLowerCase() === cleanEmail);
    if (existing) {
      return { success: false, error: 'Email sudah terdaftar. Silakan login ke akun Anda.' };
    }

    const newGuest: User = {
      id: `usr-guest-${Date.now()}`,
      name: cleanName,
      email: cleanEmail,
      phone: cleanPhone,
      role: 'GUEST',
      createdAt: new Date().toISOString(),
    };

    const updatedAccounts = [...accounts, { user: newGuest, password: cleanPassword }];
    saveStoredAccounts(updatedAccounts);

    addAuditLog('GUEST_REGISTERED', 'User', cleanName, `Pendaftaran akun Guest berhasil untuk ${cleanEmail}`);
    setIsFirebaseSession(false);
    setUser(newGuest);
    return { success: true, user: newGuest };
  };

  const register = async (
    name: string,
    email: string,
    phone: string,
    password: string,
    requestedRole?: Role
  ) => {
    if (requestedRole === 'OWNER') {
      return {
        success: false,
        error: 'Pendaftaran akun Owner hanya dapat dilakukan melalui tautan undangan resmi (Owner Invitation). Silakan hubungi pengelola sistem.',
      };
    }
    return registerGuest(name, email, phone, password);
  };

  const registerOwnerWithInvitation = async (
    rawToken: string,
    name: string,
    phone: string,
    password: string
  ) => {
    localStorage.removeItem('villare_user');
    localStorage.removeItem('villare_auth_token');
    localStorage.removeItem('villare_temp_cache');
    setIsFirebaseSession(false);

    const res = await acceptOwnerInvitation(rawToken, { name, phone, password });
    if (!res.success || !res.user) {
      return { success: false, error: res.error || 'Pendaftaran gagal.' };
    }

    setUser(res.user);
    return { success: true, user: res.user };
  };

  const logout = () => {
    if (user) {
      addAuditLog('USER_LOGOUT', 'Session', user.name, `Logout dilakukan (${user.role})`);
    }
    signOut(auth).catch(() => {});
    setIsFirebaseSession(false);
    setUser(null);
    setToken(null);
    localStorage.removeItem('villare_user');
    localStorage.removeItem('villare_auth_token');
    localStorage.removeItem('villare_temp_cache');
  };

  const updateProfile = (data: Partial<User>) => {
    if (user) {
      const sanitizedPatch = { ...data };
      delete sanitizedPatch.role;
      if ('avatar' in sanitizedPatch && !sanitizedPatch.avatar) {
        sanitizedPatch.avatar = undefined;
      }

      const updated = sanitizeClientUser({ ...user, ...sanitizedPatch, role: user.role }) || {
        ...user,
        ...sanitizedPatch,
        role: user.role,
      };
      setUser(updated);
      safeStorageSet('villare_user', JSON.stringify(updated));

      const accounts = getStoredAccounts();
      const prevEmail = (user.email || '').toLowerCase();
      const idx = accounts.findIndex(
        (a) => a.user.id === user.id || (a.user.email || '').toLowerCase() === prevEmail
      );
      if (idx !== -1) {
        accounts[idx].user = updated;
        saveStoredAccounts(accounts);
      }
    }
  };

  const createInvitation = useCallback(
    async (email: string, expiresInHours?: number, notes?: string) => {
      if (!user || user.role !== 'OWNER') {
        return {
          success: false,
          error: '403 Forbidden: Hanya akun dengan peran OWNER yang berwenang membuat undangan.',
        };
      }
      return createOwnerInvitation(user, email, expiresInHours, notes, token || undefined);
    },
    [user, token]
  );

  const revokeInvitation = useCallback(
    async (invitationId: string) => {
      if (!user || user.role !== 'OWNER') {
        return {
          success: false,
          error: '403 Forbidden: Hanya akun dengan peran OWNER yang berwenang mencabut undangan.',
        };
      }
      return revokeOwnerInvitation(user, invitationId, token || undefined);
    },
    [user, token]
  );

  const getInvitations = useCallback(() => {
    if (!user || user.role !== 'OWNER') {
      return [];
    }
    return getStoredInvitations();
  }, [user]);

  return (
    <AuthContext.Provider
      value={{
        user,
        role: user ? user.role : null,
        token,
        isAuthenticated: !!user,
        hasRole,
        login,
        loginWithGoogle,
        registerGuest,
        register,
        registerOwnerWithInvitation,
        logout,
        updateProfile,
        createInvitation,
        revokeInvitation,
        getInvitations,
        verifyInvitationToken,
        refreshAuthToken,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
};

export const useAuth = () => {
  const context = useContext(AuthContext);
  if (!context) {
    throw new Error('useAuth must be used within an AuthProvider');
  }
  return context;
};
