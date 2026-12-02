import React, { useState, useMemo, useEffect, useCallback } from 'react';
import { useAuth } from '../../context/AuthContext';
import { useVilla } from '../../context/VillaContext';
import { UserAvatar } from '../../components/common/UserAvatar';
import { getStoredAccounts, saveStoredAccounts } from '../../services/invitationService';
import { formatIDR, formatDate, formatDateTime } from '../../utils/format';
import { Booking } from '../../types';
import {
  Search,
  Mail,
  Phone,
  Calendar,
  User,
  KeyRound,
  ShieldCheck,
  Copy,
  Check,
  Eye,
  EyeOff,
  Edit3,
  X,
  RefreshCw,
  Lock,
  Sparkles,
  CheckCircle2,
  AlertCircle,
  Trash2,
  Fingerprint,
  CreditCard,
} from 'lucide-react';

interface ServerGuestAccount {
  id: string;
  name: string;
  email: string;
  phone: string;
  role: 'GUEST';
  avatar?: string;
  createdAt: string;
  updatedAt?: string;
  passwordUpdatedAt?: string;
  notes?: string;
  hasPassword?: boolean;
  authProvider?: string;
}

interface MergedGuestRecord {
  key: string;
  id: string;
  name: string;
  email: string;
  phone: string;
  role: 'GUEST';
  avatar?: string;
  createdAt?: string;
  updatedAt?: string;
  passwordUpdatedAt?: string;
  notes?: string;
  isRegisteredAccount: boolean;
  hasPassword: boolean;
  authProvider?: string;
  bookingCount: number;
  totalSpent: number;
  lastBooking?: string;
  recentProperty?: string;
  bookings: Booking[];
}

function generateSecureTempPassword(): string {
  const upper = 'ABCDEFGHJKLMNPQRSTUVWXYZ';
  const lower = 'abcdefghijkmnpqrstuvwxyz';
  const digits = '23456789';
  const symbols = '!@#$%';
  const all = upper + lower + digits + symbols;
  const bytes = new Uint32Array(12);
  window.crypto.getRandomValues(bytes);

  const chars = [
    upper[bytes[0] % upper.length],
    lower[bytes[1] % lower.length],
    digits[bytes[2] % digits.length],
    symbols[bytes[3] % symbols.length],
  ];
  for (let i = 4; i < 12; i++) {
    chars.push(all[bytes[i] % all.length]);
  }
  return chars.join('');
}

export const OwnerGuests: React.FC = () => {
  const { token } = useAuth();
  const { bookings, payments, removeGuestOperationalData } = useVilla();

  const [serverGuests, setServerGuests] = useState<ServerGuestAccount[]>([]);
  const [isLoading, setIsLoading] = useState(false);
  const [fetchError, setFetchError] = useState<string | null>(null);
  const [actionNotice, setActionNotice] = useState<string | null>(null);

  const [searchTerm, setSearchTerm] = useState('');
  const [accountFilter, setAccountFilter] = useState<'all' | 'registered' | 'booking_only'>('all');

  const [copiedKey, setCopiedKey] = useState<string | null>(null);
  const [selectedGuestKey, setSelectedGuestKey] = useState<string | null>(null);

  // Edit Guest Profile Modal State
  const [isEditingProfile, setIsEditingProfile] = useState(false);
  const [editName, setEditName] = useState('');
  const [editEmail, setEditEmail] = useState('');
  const [editPhone, setEditPhone] = useState('');
  const [editNotes, setEditNotes] = useState('');
  const [profileSaving, setProfileSaving] = useState(false);
  const [profileError, setProfileError] = useState<string | null>(null);
  const [profileSuccess, setProfileSuccess] = useState<string | null>(null);

  // Reset Password Modal State
  const [showResetForm, setShowResetForm] = useState(false);
  const [tempPasswordInput, setTempPasswordInput] = useState('');
  const [showTempPassword, setShowTempPassword] = useState(false);
  const [resetSaving, setResetSaving] = useState(false);
  const [resetError, setResetError] = useState<string | null>(null);
  const [issuedTempPassword, setIssuedTempPassword] = useState<string | null>(null);

  // Delete Guest Confirmation Modal State
  const [guestPendingDelete, setGuestPendingDelete] = useState<MergedGuestRecord | null>(null);
  const [isDeletingGuest, setIsDeletingGuest] = useState(false);
  const [deleteGuestError, setDeleteGuestError] = useState<string | null>(null);

  const loadLocalGuestsFallback = useCallback((): ServerGuestAccount[] => {
    return getStoredAccounts()
      .filter((a) => a.user.role === 'GUEST')
      .map((a) => ({
        id: a.user.id,
        name: a.user.name,
        email: a.user.email,
        phone: a.user.phone,
        role: 'GUEST',
        avatar: a.user.avatar,
        createdAt: a.user.createdAt,
        notes: a.user.notes,
        hasPassword: Boolean(a.password),
        authProvider: a.password ? 'Email & Kata Sandi (Lokal)' : 'Google Sign-In / OAuth',
      }));
  }, []);

  const fetchGuestsFromServer = useCallback(async () => {
    if (!token) {
      setServerGuests(loadLocalGuestsFallback());
      return;
    }
    setIsLoading(true);
    setFetchError(null);
    try {
      const res = await fetch('/api/owner/guests', {
        headers: {
          Authorization: `Bearer ${token}`,
          Accept: 'application/json',
        },
      });
      const contentType = res.headers.get('content-type') || '';
      if (res.status === 404 || !contentType.includes('application/json')) {
        setServerGuests(loadLocalGuestsFallback());
        return;
      }
      const json = await res.json().catch(() => ({}));
      if (res.ok && json.success && Array.isArray(json.data)) {
        setServerGuests(json.data);
      } else if (json.error) {
        setFetchError(json.error);
      }
    } catch {
      setServerGuests(loadLocalGuestsFallback());
    } finally {
      setIsLoading(false);
    }
  }, [token, loadLocalGuestsFallback]);

  useEffect(() => {
    fetchGuestsFromServer();
  }, [fetchGuestsFromServer]);

  const mergedGuests = useMemo<MergedGuestRecord[]>(() => {
    const map = new Map<string, MergedGuestRecord>();

    // 1. Seed registered accounts from backend
    serverGuests.forEach((acc) => {
      const emailKey = acc.email.trim().toLowerCase();
      map.set(emailKey, {
        key: emailKey,
        id: acc.id,
        name: acc.name,
        email: acc.email,
        phone: acc.phone,
        role: 'GUEST',
        avatar: acc.avatar,
        createdAt: acc.createdAt,
        updatedAt: acc.updatedAt,
        passwordUpdatedAt: acc.passwordUpdatedAt,
        notes: acc.notes,
        isRegisteredAccount: true,
        hasPassword: Boolean(acc.hasPassword),
        authProvider:
          acc.authProvider ||
          (acc.hasPassword ? 'Email & Kata Sandi (scrypt)' : 'Google Sign-In / OAuth'),
        bookingCount: 0,
        totalSpent: 0,
        bookings: [],
      });
    });

    // 2. Merge booking history (matching by email or guestId)
    bookings.forEach((b) => {
      const emailKey = b.guestEmail.trim().toLowerCase();
      let record = map.get(emailKey);
      if (!record) {
        for (const candidate of map.values()) {
          if (candidate.id === b.guestId) {
            record = candidate;
            break;
          }
        }
      }

      if (!record) {
        record = {
          key: emailKey,
          id: b.guestId || `booking-guest-${emailKey}`,
          name: b.guestName,
          email: b.guestEmail,
          phone: b.guestPhone,
          role: 'GUEST',
          isRegisteredAccount: false,
          hasPassword: false,
          authProvider: 'Tamu Non-Akun (Via Booking)',
          bookingCount: 0,
          totalSpent: 0,
          lastBooking: b.checkIn,
          recentProperty: b.propertyName,
          bookings: [],
        };
        map.set(emailKey, record);
      }

      record.bookingCount += 1;
      record.bookings.push(b);
      if (b.paymentStatus === 'Paid') {
        record.totalSpent += b.totalPrice;
      }
      if (!record.lastBooking || new Date(b.checkIn) >= new Date(record.lastBooking)) {
        record.lastBooking = b.checkIn;
        record.recentProperty = b.propertyName;
      }
      if (!record.phone && b.guestPhone) {
        record.phone = b.guestPhone;
      }
    });

    return Array.from(map.values()).sort((a, b) => {
      if (a.isRegisteredAccount !== b.isRegisteredAccount) {
        return a.isRegisteredAccount ? -1 : 1;
      }
      return b.totalSpent - a.totalSpent;
    });
  }, [serverGuests, bookings]);

  const filteredGuests = useMemo(() => {
    return mergedGuests.filter((g) => {
      if (accountFilter === 'registered' && !g.isRegisteredAccount) return false;
      if (accountFilter === 'booking_only' && g.isRegisteredAccount) return false;
      if (searchTerm.trim()) {
        const term = searchTerm.toLowerCase();
        return (
          g.name.toLowerCase().includes(term) ||
          g.email.toLowerCase().includes(term) ||
          g.phone.toLowerCase().includes(term) ||
          g.id.toLowerCase().includes(term)
        );
      }
      return true;
    });
  }, [mergedGuests, accountFilter, searchTerm]);

  const selectedGuest = useMemo(
    () => mergedGuests.find((g) => g.key === selectedGuestKey) || null,
    [mergedGuests, selectedGuestKey]
  );

  const registeredCount = mergedGuests.filter((g) => g.isRegisteredAccount).length;
  const totalRevenueAllGuests = mergedGuests.reduce((sum, g) => sum + g.totalSpent, 0);

  const handleCopy = (value: string, key: string) => {
    if (!value) return;
    navigator.clipboard.writeText(value);
    setCopiedKey(key);
    setTimeout(() => {
      setCopiedKey((prev) => (prev === key ? null : prev));
    }, 2000);
  };

  const openGuestDetail = (guest: MergedGuestRecord) => {
    setSelectedGuestKey(guest.key);
    setIsEditingProfile(false);
    setEditName(guest.name);
    setEditEmail(guest.email);
    setEditPhone(guest.phone);
    setEditNotes(guest.notes || '');
    setProfileError(null);
    setProfileSuccess(null);

    setShowResetForm(false);
    setTempPasswordInput('');
    setShowTempPassword(false);
    setResetError(null);
    setIssuedTempPassword(null);
  };

  const syncGuestAccountToLocalStorage = (updatedUser: ServerGuestAccount, previousEmail: string, newPassword?: string) => {
    const accounts = getStoredAccounts();
    const idx = accounts.findIndex(
      (a) => a.user.id === updatedUser.id || a.user.email.toLowerCase() === previousEmail.toLowerCase()
    );
    if (idx !== -1) {
      accounts[idx] = {
        user: {
          ...accounts[idx].user,
          name: updatedUser.name,
          email: updatedUser.email,
          phone: updatedUser.phone,
          notes: updatedUser.notes,
          avatar: updatedUser.avatar,
        },
        password: newPassword ?? accounts[idx].password,
      };
      saveStoredAccounts(accounts);
    }
    try {
      const activeUserRaw = localStorage.getItem('villare_user');
      if (activeUserRaw) {
        const activeUser = JSON.parse(activeUserRaw);
        if (
          activeUser &&
          (activeUser.id === updatedUser.id ||
            activeUser.email?.toLowerCase() === previousEmail.toLowerCase())
        ) {
          localStorage.setItem(
            'villare_user',
            JSON.stringify({
              ...activeUser,
              name: updatedUser.name,
              email: updatedUser.email,
              phone: updatedUser.phone,
              notes: updatedUser.notes,
            })
          );
        }
      }
    } catch {
      // ignore storage errors
    }
  };

  const handleSaveProfile = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedGuest || !selectedGuest.isRegisteredAccount) return;

    const cleanName = editName.trim();
    const cleanEmail = editEmail.trim().toLowerCase();
    const cleanPhone = editPhone.trim();
    const cleanNotes = editNotes.trim();
    const prevEmail = selectedGuest.email;

    setProfileError(null);
    setProfileSuccess(null);
    setProfileSaving(true);

    const applyLocalSave = () => {
      const updatedUser: ServerGuestAccount = {
        id: selectedGuest.id,
        name: cleanName,
        email: cleanEmail,
        phone: cleanPhone,
        role: 'GUEST',
        avatar: selectedGuest.avatar,
        createdAt: selectedGuest.createdAt || new Date().toISOString(),
        passwordUpdatedAt: selectedGuest.passwordUpdatedAt,
        notes: cleanNotes || undefined,
        hasPassword: selectedGuest.hasPassword,
      };
      syncGuestAccountToLocalStorage(updatedUser, prevEmail);
      setServerGuests((prev) => prev.map((u) => (u.id === selectedGuest.id ? updatedUser : u)));
      setSelectedGuestKey(cleanEmail);
      setProfileSuccess('Data kredensial & kontak tamu berhasil diperbarui.');
      setIsEditingProfile(false);
    };

    try {
      if (!token) {
        applyLocalSave();
        return;
      }

      const res = await fetch(`/api/owner/guests/${selectedGuest.id}`, {
        method: 'PATCH',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({
          name: cleanName,
          email: cleanEmail,
          phone: cleanPhone,
          notes: cleanNotes,
        }),
      });
      const contentType = res.headers.get('content-type') || '';
      if (res.status === 404 || !contentType.includes('application/json')) {
        applyLocalSave();
        return;
      }
      const json = await res.json().catch(() => ({}));
      if (!res.ok || !json.success) {
        setProfileError(json.error || 'Gagal memperbarui data akun tamu.');
      } else {
        syncGuestAccountToLocalStorage(json.user, prevEmail);
        setServerGuests((prev) =>
          prev.map((u) => (u.id === selectedGuest.id ? json.user : u))
        );
        if (json.user?.email) {
          setSelectedGuestKey(json.user.email.toLowerCase());
        }
        setProfileSuccess('Data kredensial & kontak tamu berhasil diperbarui.');
        setIsEditingProfile(false);
      }
    } catch {
      applyLocalSave();
    } finally {
      setProfileSaving(false);
    }
  };

  const handleResetPassword = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedGuest || !selectedGuest.isRegisteredAccount) return;

    const cleanPwd = tempPasswordInput.trim();
    if (cleanPwd.length < 6) {
      setResetError('Password sementara minimal 6 karakter.');
      return;
    }

    setResetError(null);
    setResetSaving(true);

    const applyLocalPasswordReset = () => {
      const updatedUser: ServerGuestAccount = {
        id: selectedGuest.id,
        name: selectedGuest.name,
        email: selectedGuest.email,
        phone: selectedGuest.phone,
        role: 'GUEST',
        avatar: selectedGuest.avatar,
        createdAt: selectedGuest.createdAt || new Date().toISOString(),
        passwordUpdatedAt: new Date().toISOString(),
        notes: selectedGuest.notes,
        hasPassword: true,
      };
      syncGuestAccountToLocalStorage(updatedUser, selectedGuest.email, cleanPwd);
      setServerGuests((prev) => prev.map((u) => (u.id === selectedGuest.id ? updatedUser : u)));
      setIssuedTempPassword(cleanPwd);
      setTempPasswordInput('');
      setShowResetForm(false);
    };

    try {
      if (!token) {
        applyLocalPasswordReset();
        return;
      }

      const res = await fetch(`/api/owner/guests/${selectedGuest.id}/reset-password`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({ newPassword: cleanPwd }),
      });
      const contentType = res.headers.get('content-type') || '';
      if (res.status === 404 || !contentType.includes('application/json')) {
        applyLocalPasswordReset();
        return;
      }
      const json = await res.json().catch(() => ({}));
      if (!res.ok || !json.success) {
        setResetError(json.error || 'Gagal menetapkan password sementara.');
      } else {
        syncGuestAccountToLocalStorage(json.user, selectedGuest.email, cleanPwd);
        setServerGuests((prev) =>
          prev.map((u) => (u.id === selectedGuest.id ? json.user : u))
        );
        setIssuedTempPassword(cleanPwd);
        setTempPasswordInput('');
        setShowResetForm(false);
      }
    } catch {
      applyLocalPasswordReset();
    } finally {
      setResetSaving(false);
    }
  };

  const handleConfirmDeleteGuest = async () => {
    if (!guestPendingDelete) return;
    const target = guestPendingDelete;
    setIsDeletingGuest(true);
    setDeleteGuestError(null);

    const finalizeLocalDelete = () => {
      const accounts = getStoredAccounts();
      const filteredAccounts = accounts.filter(
        (a) =>
          !(
            a.user.role === 'GUEST' &&
            (a.user.id === target.id ||
              a.user.email.trim().toLowerCase() === target.email.trim().toLowerCase())
          )
      );
      if (filteredAccounts.length !== accounts.length) {
        saveStoredAccounts(filteredAccounts);
      }

      removeGuestOperationalData(target.id, target.email);
      setServerGuests((prev) =>
        prev.filter(
          (u) =>
            u.id !== target.id &&
            u.email.trim().toLowerCase() !== target.email.trim().toLowerCase()
        )
      );

      if (selectedGuestKey === target.key) {
        setSelectedGuestKey(null);
      }
      setGuestPendingDelete(null);
      setActionNotice(
        `Data tamu "${target.name}" (${target.email}) beserta riwayat terkait berhasil dihapus dari sistem.`
      );
      setTimeout(() => setActionNotice(null), 5000);
    };

    try {
      if (!token) {
        finalizeLocalDelete();
        return;
      }

      const res = await fetch(
        `/api/owner/guests/${encodeURIComponent(target.id)}?email=${encodeURIComponent(target.email)}`,
        {
          method: 'DELETE',
          headers: {
            Authorization: `Bearer ${token}`,
            Accept: 'application/json',
          },
        }
      );

      const contentType = res.headers.get('content-type') || '';
      if (res.status === 404 || !contentType.includes('application/json')) {
        // Static preview or already removed on server
        finalizeLocalDelete();
        return;
      }

      const json = await res.json().catch(() => ({}));
      if (!res.ok || !json.success) {
        setDeleteGuestError(json.error || 'Gagal menghapus data tamu dari server.');
      } else {
        finalizeLocalDelete();
      }
    } catch {
      finalizeLocalDelete();
    } finally {
      setIsDeletingGuest(false);
    }
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="font-serif text-2xl font-semibold text-[#19201E]">
            Data Tamu & Akses Kredensial Akun
          </h1>
          <p className="text-xs text-neutral-500 mt-1">
            Kelola informasi identitas penyewa villa (nama, email/Gmail, nomor HP, status akun, pemulihan password, penghapusan data tamu, dan riwayat reservasi).
          </p>
        </div>

        <button
          type="button"
          onClick={fetchGuestsFromServer}
          disabled={isLoading}
          className="px-4 py-2 bg-white hover:bg-[#FAF8F5] border border-[#EAE8E2] text-xs font-medium text-[#19201E] rounded-xl flex items-center gap-2 shadow-xs transition-colors self-start sm:self-auto"
        >
          <RefreshCw className={`w-3.5 h-3.5 text-[#B8935A] ${isLoading ? 'animate-spin' : ''}`} />
          <span>Muat Ulang Data Akun</span>
        </button>
      </div>

      {actionNotice && (
        <div className="p-3.5 bg-emerald-50 border border-emerald-200 text-emerald-800 rounded-2xl text-xs font-medium flex items-center gap-2">
          <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
          <span>{actionNotice}</span>
        </div>
      )}

      {fetchError && (
        <div className="p-3.5 bg-amber-50 border border-amber-200 text-amber-800 rounded-2xl text-xs flex items-center gap-2">
          <AlertCircle className="w-4 h-4 text-amber-600 shrink-0" />
          <span>{fetchError}</span>
        </div>
      )}

      {/* Summary KPI Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <div className="bg-white p-5 rounded-2xl border border-[#EAE8E2] shadow-xs">
          <p className="text-[11px] uppercase tracking-wider font-semibold text-neutral-400">
            Total Tamu & Penyewa
          </p>
          <p className="font-serif text-2xl font-semibold text-[#19201E] mt-1">
            {mergedGuests.length} Tamu
          </p>
          <p className="text-[11px] text-neutral-500 mt-0.5">Gabungan akun terdaftar & riwayat booking</p>
        </div>

        <div className="bg-white p-5 rounded-2xl border border-[#EAE8E2] shadow-xs">
          <p className="text-[11px] uppercase tracking-wider font-semibold text-neutral-400">
            Akun Guest Terdaftar
          </p>
          <p className="font-serif text-2xl font-semibold text-emerald-700 mt-1">
            {registeredCount} Akun
          </p>
          <p className="text-[11px] text-neutral-500 mt-0.5">Kredensial terenkripsi di server</p>
        </div>

        <div className="bg-white p-5 rounded-2xl border border-[#EAE8E2] shadow-xs">
          <p className="text-[11px] uppercase tracking-wider font-semibold text-neutral-400">
            Total Transaksi Tamu (Paid)
          </p>
          <p className="font-mono text-xl font-bold text-[#19201E] mt-1 tabular-nums">
            {formatIDR(totalRevenueAllGuests)}
          </p>
          <p className="text-[11px] text-neutral-500 mt-0.5">Akumulasi reservasi terbayar</p>
        </div>
      </div>

      {/* Search & Filter Bar */}
      <div className="bg-white p-4 rounded-2xl border border-[#EAE8E2] shadow-sm flex flex-col sm:flex-row items-center justify-between gap-3">
        <div className="relative flex-1 w-full sm:max-w-sm">
          <Search className="absolute left-3.5 top-2.5 w-4 h-4 text-neutral-400" />
          <input
            type="text"
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            placeholder="Cari nama, Gmail/email, nomor HP, atau ID akun..."
            className="w-full pl-10 pr-4 py-2 text-xs bg-[#F8F7F4] border border-[#EAE8E2] rounded-xl focus:outline-none focus:border-[#B8935A]"
          />
        </div>

        <div className="flex items-center gap-2 w-full sm:w-auto justify-between sm:justify-end">
          <select
            value={accountFilter}
            onChange={(e) => setAccountFilter(e.target.value as any)}
            className="px-3 py-2 text-xs bg-[#F8F7F4] border border-[#EAE8E2] rounded-xl focus:outline-none focus:border-[#B8935A] cursor-pointer"
          >
            <option value="all">Semua Tamu ({mergedGuests.length})</option>
            <option value="registered">Akun Terdaftar ({registeredCount})</option>
            <option value="booking_only">Data Booking Saja ({mergedGuests.length - registeredCount})</option>
          </select>
        </div>
      </div>

      {/* Guest Table */}
      <div className="bg-white rounded-3xl border border-[#EAE8E2] shadow-sm overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead className="bg-[#FAF9F6] border-b border-neutral-100 text-neutral-400 font-semibold uppercase text-[10px] tracking-wider">
              <tr>
                <th className="py-3.5 px-6">Nama & ID Akun</th>
                <th className="py-3.5 px-6">Gmail / Email & No. HP</th>
                <th className="py-3.5 px-6 text-center">Password / Akses</th>
                <th className="py-3.5 px-6 text-center">Reservasi</th>
                <th className="py-3.5 px-6 text-right">Total Transaksi</th>
                <th className="py-3.5 px-6 text-right">Aksi</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-neutral-100">
              {filteredGuests.length === 0 ? (
                <tr>
                  <td colSpan={6} className="py-12 text-center text-neutral-400">
                    Tidak ada data tamu yang cocok dengan pencarian Anda.
                  </td>
                </tr>
              ) : (
                filteredGuests.map((g) => (
                  <tr key={g.key} className="hover:bg-neutral-50 transition-colors">
                    <td className="py-4 px-6">
                      <div className="flex items-center gap-3">
                        <UserAvatar
                          name={g.name}
                          avatar={g.avatar}
                          size="lg"
                          className="w-9 h-9 text-xs"
                          borderClassName="border border-[#EAE0CD]"
                        />
                        <div>
                          <div className="flex items-center gap-2">
                            <p className="font-semibold text-neutral-900">{g.name}</p>
                            <span
                              className={`px-2 py-0.5 rounded-full text-[9px] font-bold uppercase tracking-wider ${
                                g.isRegisteredAccount
                                  ? 'bg-emerald-50 text-emerald-700 border border-emerald-200'
                                  : 'bg-neutral-100 text-neutral-600'
                              }`}
                            >
                              {g.isRegisteredAccount ? 'Akun Aktif' : 'Via Booking'}
                            </span>
                          </div>
                          <p className="text-[10px] font-mono text-neutral-400 mt-0.5">
                            ID: {g.id}
                          </p>
                        </div>
                      </div>
                    </td>

                    <td className="py-4 px-6 space-y-1">
                      <div className="flex items-center gap-1.5 text-neutral-800">
                        <Mail className="w-3.5 h-3.5 text-[#B8935A] shrink-0" />
                        <span className="font-medium">{g.email}</span>
                        <button
                          type="button"
                          onClick={() => handleCopy(g.email, `email-${g.key}`)}
                          className="p-0.5 text-neutral-400 hover:text-[#19201E]"
                          title="Salin email"
                        >
                          {copiedKey === `email-${g.key}` ? (
                            <Check className="w-3 h-3 text-emerald-600" />
                          ) : (
                            <Copy className="w-3 h-3" />
                          )}
                        </button>
                      </div>
                      <div className="flex items-center gap-1.5 text-neutral-600">
                        <Phone className="w-3.5 h-3.5 text-neutral-400 shrink-0" />
                        <span>{g.phone || '-'}</span>
                        {g.phone && (
                          <button
                            type="button"
                            onClick={() => handleCopy(g.phone, `phone-${g.key}`)}
                            className="p-0.5 text-neutral-400 hover:text-[#19201E]"
                            title="Salin nomor HP"
                          >
                            {copiedKey === `phone-${g.key}` ? (
                              <Check className="w-3 h-3 text-emerald-600" />
                            ) : (
                              <Copy className="w-3 h-3" />
                            )}
                          </button>
                        )}
                      </div>
                    </td>

                    <td className="py-4 px-6 text-center">
                      {g.isRegisteredAccount ? (
                        <div className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-[#FAF8F5] border border-[#EBE3D5] text-[11px] font-mono text-neutral-700">
                          <Lock className="w-3 h-3 text-[#B8935A]" />
                          <span>••••••••</span>
                        </div>
                      ) : (
                        <span className="text-[11px] text-neutral-400 italic">
                          Belum punya akun
                        </span>
                      )}
                    </td>

                    <td className="py-4 px-6 text-center">
                      <span className="inline-block px-2.5 py-1 rounded-full bg-neutral-100 text-neutral-800 font-semibold font-mono text-[11px]">
                        {g.bookingCount} Reservasi
                      </span>
                      {g.lastBooking && (
                        <p className="text-[10px] text-neutral-400 mt-1">
                          Terakhir: {formatDate(g.lastBooking)}
                        </p>
                      )}
                    </td>

                    <td className="py-4 px-6 text-right font-mono font-bold text-[#19201E] tabular-nums">
                      {formatIDR(g.totalSpent)}
                    </td>

                    <td className="py-4 px-6 text-right">
                      <div className="inline-flex items-center justify-end gap-1.5">
                        <button
                          type="button"
                          onClick={() => openGuestDetail(g)}
                          className="px-3 py-1.5 bg-[#19201E] hover:bg-[#B8935A] text-white rounded-xl text-[11px] font-semibold transition-colors inline-flex items-center gap-1.5 shadow-xs"
                        >
                          <KeyRound className="w-3.5 h-3.5" />
                          <span>Lihat Kredensial</span>
                        </button>
                        <button
                          type="button"
                          onClick={() => {
                            setDeleteGuestError(null);
                            setGuestPendingDelete(g);
                          }}
                          className="p-1.5 border border-rose-200 text-rose-600 hover:bg-rose-50 rounded-xl transition-colors"
                          title={`Hapus data ${g.name}`}
                          aria-label={`Hapus data ${g.name}`}
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* Modal Detail Kredensial & Profil Tamu */}
      {selectedGuest && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-sm">
          <div className="bg-white rounded-3xl max-w-2xl w-full max-h-[90vh] overflow-y-auto shadow-2xl border border-[#EAE8E2]">
            {/* Modal Header */}
            <div className="sticky top-0 bg-white z-10 px-6 sm:px-8 py-5 border-b border-neutral-100 flex items-center justify-between">
              <div className="flex items-center gap-3.5">
                <UserAvatar
                  name={selectedGuest.name}
                  avatar={selectedGuest.avatar}
                  size="lg"
                  className="w-11 h-11 text-lg font-serif"
                  borderClassName="border border-[#B8935A]"
                />
                <div>
                  <div className="flex items-center gap-2">
                    <h2 className="font-serif text-xl font-semibold text-[#19201E]">
                      {selectedGuest.name}
                    </h2>
                    <span className="px-2 py-0.5 rounded bg-[#FAF8F5] border border-[#EBE3D5] text-[#8C734B] text-[10px] font-bold uppercase tracking-wider">
                      {selectedGuest.role}
                    </span>
                  </div>
                  <p className="text-[11px] font-mono text-neutral-400">
                    {selectedGuest.id} · {selectedGuest.isRegisteredAccount ? 'Akun Terdaftar' : 'Data Booking Tamu'}
                  </p>
                </div>
              </div>

              <button
                type="button"
                onClick={() => setSelectedGuestKey(null)}
                className="p-2 text-neutral-400 hover:text-neutral-800 rounded-xl hover:bg-neutral-100 transition-colors"
                aria-label="Tutup modal"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="p-6 sm:p-8 space-y-6">
              {/* Alerts */}
              {profileSuccess && (
                <div className="p-3.5 bg-emerald-50 border border-emerald-200 text-emerald-800 text-xs rounded-xl flex items-center gap-2">
                  <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
                  <span>{profileSuccess}</span>
                </div>
              )}

              {/* Section 1: Identitas & Kontak */}
              <div className="p-5 bg-[#FAF8F5] rounded-2xl border border-[#EBE3D5] space-y-4">
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-2">
                    <User className="w-4 h-4 text-[#B8935A]" />
                    <h3 className="text-xs font-bold uppercase tracking-wider text-[#19201E]">
                      Informasi Kredensial & Kontak
                    </h3>
                  </div>
                  {selectedGuest.isRegisteredAccount && !isEditingProfile && (
                    <button
                      type="button"
                      onClick={() => {
                        setIsEditingProfile(true);
                        setProfileError(null);
                        setProfileSuccess(null);
                      }}
                      className="px-3 py-1 bg-white hover:bg-neutral-100 border border-[#DDD7CC] text-[11px] font-semibold text-[#19201E] rounded-lg flex items-center gap-1 transition-colors"
                    >
                      <Edit3 className="w-3 h-3 text-[#B8935A]" />
                      <span>Edit Data</span>
                    </button>
                  )}
                </div>

                {isEditingProfile ? (
                  <form onSubmit={handleSaveProfile} className="space-y-3 pt-1">
                    {profileError && (
                      <p className="text-xs text-rose-600 bg-rose-50 border border-rose-200 px-3 py-2 rounded-xl">
                        {profileError}
                      </p>
                    )}
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                      <div>
                        <label className="block text-[11px] font-semibold text-neutral-600 mb-1">
                          Nama Lengkap
                        </label>
                        <input
                          type="text"
                          required
                          value={editName}
                          onChange={(e) => setEditName(e.target.value)}
                          className="w-full px-3 py-2 text-xs bg-white border border-[#DDD7CC] rounded-xl focus:outline-none focus:border-[#B8935A]"
                        />
                      </div>
                      <div>
                        <label className="block text-[11px] font-semibold text-neutral-600 mb-1">
                          Email / Gmail
                        </label>
                        <input
                          type="email"
                          required
                          value={editEmail}
                          onChange={(e) => setEditEmail(e.target.value)}
                          className="w-full px-3 py-2 text-xs bg-white border border-[#DDD7CC] rounded-xl focus:outline-none focus:border-[#B8935A]"
                        />
                      </div>
                      <div>
                        <label className="block text-[11px] font-semibold text-neutral-600 mb-1">
                          No. HP / WhatsApp
                        </label>
                        <input
                          type="text"
                          required
                          value={editPhone}
                          onChange={(e) => setEditPhone(e.target.value)}
                          className="w-full px-3 py-2 text-xs bg-white border border-[#DDD7CC] rounded-xl focus:outline-none focus:border-[#B8935A]"
                        />
                      </div>
                      <div>
                        <label className="block text-[11px] font-semibold text-neutral-600 mb-1">
                          Catatan CRM Tamu
                        </label>
                        <input
                          type="text"
                          value={editNotes}
                          onChange={(e) => setEditNotes(e.target.value)}
                          placeholder="Contoh: Tamu VIP, preferensi kamar tenang"
                          className="w-full px-3 py-2 text-xs bg-white border border-[#DDD7CC] rounded-xl focus:outline-none focus:border-[#B8935A]"
                        />
                      </div>
                    </div>
                    <div className="flex justify-end gap-2 pt-2">
                      <button
                        type="button"
                        onClick={() => setIsEditingProfile(false)}
                        className="px-3.5 py-1.5 text-xs text-neutral-600 hover:bg-neutral-200 rounded-lg"
                      >
                        Batal
                      </button>
                      <button
                        type="submit"
                        disabled={profileSaving}
                        className="px-4 py-1.5 bg-[#19201E] hover:bg-[#B8935A] text-white text-xs font-semibold rounded-lg disabled:opacity-50"
                      >
                        {profileSaving ? 'Menyimpan...' : 'Simpan Perubahan'}
                      </button>
                    </div>
                  </form>
                ) : (
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
                    <div className="p-3 bg-white rounded-xl border border-[#EAE8E2]">
                      <p className="text-[10px] uppercase tracking-wider text-neutral-400">Nama Lengkap</p>
                      <p className="font-semibold text-neutral-900 mt-0.5">{selectedGuest.name}</p>
                    </div>

                    <div className="p-3 bg-white rounded-xl border border-[#EAE8E2] flex items-center justify-between gap-2">
                      <div className="min-w-0">
                        <p className="text-[10px] uppercase tracking-wider text-neutral-400">Email / Gmail</p>
                        <p className="font-semibold text-neutral-900 mt-0.5 truncate">{selectedGuest.email}</p>
                      </div>
                      <button
                        type="button"
                        onClick={() => handleCopy(selectedGuest.email, 'modal-email')}
                        className="p-1.5 bg-[#FAF8F5] hover:bg-[#EAE8E2] rounded-lg text-neutral-600 shrink-0"
                        title="Salin email"
                      >
                        {copiedKey === 'modal-email' ? (
                          <Check className="w-3.5 h-3.5 text-emerald-600" />
                        ) : (
                          <Copy className="w-3.5 h-3.5" />
                        )}
                      </button>
                    </div>

                    <div className="p-3 bg-white rounded-xl border border-[#EAE8E2] flex items-center justify-between gap-2">
                      <div className="min-w-0">
                        <p className="text-[10px] uppercase tracking-wider text-neutral-400">No. HP / Telepon</p>
                        <p className="font-semibold text-neutral-900 mt-0.5">{selectedGuest.phone || '-'}</p>
                      </div>
                      {selectedGuest.phone && (
                        <button
                          type="button"
                          onClick={() => handleCopy(selectedGuest.phone, 'modal-phone')}
                          className="p-1.5 bg-[#FAF8F5] hover:bg-[#EAE8E2] rounded-lg text-neutral-600 shrink-0"
                          title="Salin No. HP"
                        >
                          {copiedKey === 'modal-phone' ? (
                            <Check className="w-3.5 h-3.5 text-emerald-600" />
                          ) : (
                            <Copy className="w-3.5 h-3.5" />
                          )}
                        </button>
                      )}
                    </div>

                    <div className="p-3 bg-white rounded-xl border border-[#EAE8E2]">
                      <p className="text-[10px] uppercase tracking-wider text-neutral-400">
                        {selectedGuest.createdAt ? 'Terdaftar Sejak' : 'Status Akun'}
                      </p>
                      <p className="font-semibold text-neutral-900 mt-0.5">
                        {selectedGuest.createdAt
                          ? formatDateTime(selectedGuest.createdAt)
                          : 'Reservasi Tanpa Akun'}
                      </p>
                    </div>

                    <div className="p-3 bg-white rounded-xl border border-[#EAE8E2] flex items-center justify-between gap-2">
                      <div className="min-w-0">
                        <p className="text-[10px] uppercase tracking-wider text-neutral-400">
                          UID / ID Kredensial Akun
                        </p>
                        <p className="font-mono text-[11px] font-semibold text-neutral-900 mt-0.5 truncate">
                          {selectedGuest.id}
                        </p>
                      </div>
                      <button
                        type="button"
                        onClick={() => handleCopy(selectedGuest.id, 'modal-uid')}
                        className="p-1.5 bg-[#FAF8F5] hover:bg-[#EAE8E2] rounded-lg text-neutral-600 shrink-0"
                        title="Salin UID"
                      >
                        {copiedKey === 'modal-uid' ? (
                          <Check className="w-3.5 h-3.5 text-emerald-600" />
                        ) : (
                          <Copy className="w-3.5 h-3.5" />
                        )}
                      </button>
                    </div>

                    <div className="p-3 bg-white rounded-xl border border-[#EAE8E2]">
                      <p className="text-[10px] uppercase tracking-wider text-neutral-400">
                        Metode Login & Autentikasi
                      </p>
                      <p className="font-semibold text-neutral-900 mt-0.5 flex items-center gap-1.5">
                        <Fingerprint className="w-3.5 h-3.5 text-[#B8935A] shrink-0" />
                        <span>{selectedGuest.authProvider || 'Terdaftar'}</span>
                      </p>
                    </div>

                    <div className="p-3 bg-white rounded-xl border border-[#EAE8E2]">
                      <p className="text-[10px] uppercase tracking-wider text-neutral-400">
                        Pembaruan Profil Terakhir
                      </p>
                      <p className="font-semibold text-neutral-900 mt-0.5">
                        {selectedGuest.updatedAt
                          ? formatDateTime(selectedGuest.updatedAt)
                          : selectedGuest.createdAt
                          ? formatDateTime(selectedGuest.createdAt)
                          : '-'}
                      </p>
                    </div>

                    <div className="p-3 bg-white rounded-xl border border-[#EAE8E2]">
                      <p className="text-[10px] uppercase tracking-wider text-neutral-400">
                        Status Foto Profil
                      </p>
                      <p className="font-semibold text-neutral-900 mt-0.5">
                        {selectedGuest.avatar ? 'Foto Profil Terpasang' : 'Belum Mengunggah Foto'}
                      </p>
                    </div>

                    {selectedGuest.notes && (
                      <div className="sm:col-span-2 p-3 bg-white rounded-xl border border-[#EAE8E2]">
                        <p className="text-[10px] uppercase tracking-wider text-neutral-400">Catatan CRM Owner</p>
                        <p className="text-neutral-700 mt-0.5">{selectedGuest.notes}</p>
                      </div>
                    )}
                  </div>
                )}
              </div>

              {/* Section 2: Password & Credential Access Security */}
              <div className="p-5 bg-white rounded-2xl border border-[#EAE8E2] space-y-4">
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                  <div className="flex items-center gap-2">
                    <ShieldCheck className="w-4 h-4 text-emerald-600" />
                    <h3 className="text-xs font-bold uppercase tracking-wider text-[#19201E]">
                      Keamanan Kata Sandi (Password)
                    </h3>
                  </div>

                  {selectedGuest.isRegisteredAccount && !showResetForm && (
                    <button
                      type="button"
                      onClick={() => {
                        setShowResetForm(true);
                        setResetError(null);
                        setIssuedTempPassword(null);
                      }}
                      className="px-3.5 py-1.5 bg-[#19201E] hover:bg-[#B8935A] text-white text-[11px] font-semibold rounded-xl flex items-center gap-1.5 transition-colors self-start sm:self-auto"
                    >
                      <KeyRound className="w-3.5 h-3.5" />
                      <span>Atur Password Sementara</span>
                    </button>
                  )}
                </div>

                <div className="p-3.5 bg-[#F8F7F4] rounded-xl border border-[#EAE8E2] flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                  <div>
                    <p className="text-xs font-mono font-bold text-neutral-800 tracking-widest">
                      {selectedGuest.isRegisteredAccount ? '••••••••••••' : 'Tidak ada kata sandi'}
                    </p>
                    <p className="text-[11px] text-neutral-500 mt-1">
                      {selectedGuest.isRegisteredAccount
                        ? 'Kata sandi asli tamu dienkripsi satu arah (scrypt) di server sehingga tidak dapat dibaca langsung. Anda dapat menetapkan password sementara jika tamu membutuhkan bantuan akses.'
                        : 'Tamu ini melakukan booking tanpa akun terdaftar, sehingga belum memiliki kata sandi login.'}
                    </p>
                  </div>
                  {selectedGuest.passwordUpdatedAt && (
                    <span className="text-[10px] text-neutral-400 shrink-0">
                      Diperbarui: {formatDate(selectedGuest.passwordUpdatedAt)}
                    </span>
                  )}
                </div>

                {issuedTempPassword && (
                  <div className="p-4 bg-emerald-50 border border-emerald-200 rounded-xl space-y-2">
                    <p className="text-xs font-bold text-emerald-900">
                      Password Sementara Berhasil Ditetapkan!
                    </p>
                    <p className="text-[11px] text-emerald-700">
                      Silakan salin dan kirimkan password sementara berikut kepada tamu agar dapat login kembali:
                    </p>
                    <div className="flex items-center justify-between gap-2 p-2.5 bg-white rounded-lg border border-emerald-200">
                      <code className="font-mono text-xs font-bold text-neutral-900">
                        {issuedTempPassword}
                      </code>
                      <button
                        type="button"
                        onClick={() => handleCopy(issuedTempPassword, 'temp-pwd')}
                        className="px-2.5 py-1 bg-emerald-600 hover:bg-emerald-700 text-white rounded-md text-[11px] font-semibold flex items-center gap-1"
                      >
                        {copiedKey === 'temp-pwd' ? (
                          <>
                            <Check className="w-3 h-3" />
                            <span>Tersalin</span>
                          </>
                        ) : (
                          <>
                            <Copy className="w-3 h-3" />
                            <span>Salin</span>
                          </>
                        )}
                      </button>
                    </div>
                  </div>
                )}

                {showResetForm && selectedGuest.isRegisteredAccount && (
                  <form onSubmit={handleResetPassword} className="p-4 bg-[#FAF8F5] border border-[#EBE3D5] rounded-xl space-y-3">
                    {resetError && (
                      <p className="text-xs text-rose-600 bg-rose-50 border border-rose-200 px-3 py-2 rounded-lg">
                        {resetError}
                      </p>
                    )}
                    <div>
                      <div className="flex items-center justify-between mb-1">
                        <label className="text-[11px] font-semibold text-neutral-700">
                          Password Sementara Baru (Min. 6 Karakter)
                        </label>
                        <button
                          type="button"
                          onClick={() => {
                            setTempPasswordInput(generateSecureTempPassword());
                            setShowTempPassword(true);
                          }}
                          className="text-[11px] font-semibold text-[#B8935A] hover:underline flex items-center gap-1"
                        >
                          <Sparkles className="w-3 h-3" />
                          <span>Buat Acak</span>
                        </button>
                      </div>
                      <div className="relative">
                        <input
                          type={showTempPassword ? 'text' : 'password'}
                          required
                          minLength={6}
                          value={tempPasswordInput}
                          onChange={(e) => setTempPasswordInput(e.target.value)}
                          placeholder="Masukkan password sementara baru..."
                          className="w-full pr-10 pl-3 py-2 text-xs bg-white border border-[#DDD7CC] rounded-xl focus:outline-none focus:border-[#B8935A]"
                        />
                        <button
                          type="button"
                          onClick={() => setShowTempPassword((v) => !v)}
                          className="absolute right-2.5 top-2 text-neutral-400 hover:text-neutral-700"
                          title={showTempPassword ? 'Sembunyikan' : 'Tampilkan'}
                        >
                          {showTempPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                        </button>
                      </div>
                    </div>

                    <div className="flex justify-end gap-2">
                      <button
                        type="button"
                        onClick={() => setShowResetForm(false)}
                        className="px-3 py-1.5 text-xs text-neutral-600 hover:bg-neutral-200 rounded-lg"
                      >
                        Batal
                      </button>
                      <button
                        type="submit"
                        disabled={resetSaving}
                        className="px-4 py-1.5 bg-[#19201E] hover:bg-[#B8935A] text-white text-xs font-semibold rounded-lg disabled:opacity-50"
                      >
                        {resetSaving ? 'Menyimpan...' : 'Simpan Password Baru'}
                      </button>
                    </div>
                  </form>
                )}
              </div>

              {/* Section 3: Riwayat Reservasi Tamu */}
              <div className="space-y-3">
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-2">
                    <Calendar className="w-4 h-4 text-[#B8935A]" />
                    <h3 className="text-xs font-bold uppercase tracking-wider text-[#19201E]">
                      Riwayat Reservasi ({selectedGuest.bookings.length})
                    </h3>
                  </div>
                  <span className="font-mono text-xs font-bold text-[#19201E]">
                    Total Paid: {formatIDR(selectedGuest.totalSpent)}
                  </span>
                </div>

                {selectedGuest.bookings.length === 0 ? (
                  <p className="text-xs text-neutral-400 bg-[#FAF9F6] p-4 rounded-2xl border border-dashed border-neutral-200 text-center">
                    Tamu ini belum memiliki riwayat reservasi villa.
                  </p>
                ) : (
                  <div className="space-y-2">
                    {selectedGuest.bookings.map((b) => (
                      <div
                        key={b.id}
                        className="p-3.5 bg-[#FAF9F6] rounded-xl border border-[#EAE8E2] flex flex-col sm:flex-row sm:items-center justify-between gap-2 text-xs"
                      >
                        <div>
                          <div className="flex items-center gap-2">
                            <span className="font-mono font-bold text-neutral-900">{b.id}</span>
                            <span className="text-[10px] px-2 py-0.5 rounded bg-white border border-neutral-200 font-semibold">
                              {b.bookingStatus}
                            </span>
                            <span
                              className={`text-[10px] px-2 py-0.5 rounded font-semibold ${
                                b.paymentStatus === 'Paid'
                                  ? 'bg-emerald-50 text-emerald-700'
                                  : 'bg-amber-50 text-amber-700'
                              }`}
                            >
                              {b.paymentStatus}
                            </span>
                          </div>
                          <p className="text-neutral-700 font-medium mt-1">
                            {b.propertyName} — {b.unitName}
                          </p>
                          <p className="text-[11px] text-neutral-400">
                            {formatDate(b.checkIn)} s/d {formatDate(b.checkOut)} ({b.totalNights} Malam)
                          </p>
                        </div>
                        <div className="text-left sm:text-right font-mono font-bold text-neutral-900 tabular-nums">
                          {formatIDR(b.totalPrice)}
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </div>

              {/* Section 4: Riwayat Transaksi Pembayaran Tamu */}
              {(() => {
                const guestBookingIds = new Set(selectedGuest.bookings.map((b) => b.id));
                const guestPayments = payments.filter(
                  (p) => p.guestId === selectedGuest.id || guestBookingIds.has(p.bookingId)
                );
                return (
                  <div className="space-y-3">
                    <div className="flex items-center gap-2">
                      <CreditCard className="w-4 h-4 text-[#B8935A]" />
                      <h3 className="text-xs font-bold uppercase tracking-wider text-[#19201E]">
                        Riwayat Pembayaran ({guestPayments.length})
                      </h3>
                    </div>

                    {guestPayments.length === 0 ? (
                      <p className="text-xs text-neutral-400 bg-[#FAF9F6] p-3.5 rounded-2xl border border-dashed border-neutral-200 text-center">
                        Belum ada catatan transaksi pembayaran dari tamu ini.
                      </p>
                    ) : (
                      <div className="space-y-2">
                        {guestPayments.map((p) => (
                          <div
                            key={p.id}
                            className="p-3 bg-[#FAF9F6] rounded-xl border border-[#EAE8E2] flex items-center justify-between gap-3 text-xs"
                          >
                            <div>
                              <p className="font-mono font-semibold text-neutral-900">
                                {p.id} · <span className="font-sans font-normal text-neutral-600">{p.method}</span>
                              </p>
                              <p className="text-[11px] text-neutral-500">
                                Book: {p.bookingId} · {p.provider || '-'} · {p.proofUrl ? 'Ada Bukti Foto' : 'Tanpa Bukti'}
                              </p>
                            </div>
                            <div className="text-right">
                              <p className="font-mono font-bold text-neutral-900 tabular-nums">
                                {formatIDR(p.amount)}
                              </p>
                              <span
                                className={`inline-block text-[10px] px-2 py-0.5 rounded font-semibold ${
                                  p.status === 'Paid'
                                    ? 'bg-emerald-50 text-emerald-700'
                                    : p.status === 'Rejected'
                                    ? 'bg-rose-50 text-rose-700'
                                    : 'bg-amber-50 text-amber-700'
                                }`}
                              >
                                {p.status}
                              </span>
                            </div>
                          </div>
                        ))}
                      </div>
                    )}
                  </div>
                );
              })()}

              {/* Section 5: Hapus Data Tamu */}
              <div className="p-4 bg-rose-50/70 rounded-2xl border border-rose-200 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                <div>
                  <h4 className="text-xs font-bold text-rose-900">
                    Hapus Data Tamu dari Website
                  </h4>
                  <p className="text-[11px] text-rose-700 mt-0.5">
                    Menghapus akun kredensial guest (jika terdaftar) serta seluruh data pemesanan dan pembayaran milik tamu ini.
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => {
                    setDeleteGuestError(null);
                    setGuestPendingDelete(selectedGuest);
                  }}
                  className="px-4 py-2 bg-rose-600 hover:bg-rose-700 text-white text-xs font-semibold rounded-xl transition-colors inline-flex items-center gap-1.5 shrink-0 self-start sm:self-auto"
                >
                  <Trash2 className="w-3.5 h-3.5" />
                  <span>Hapus Tamu Ini</span>
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Confirmation Modal for Deleting Guest */}
      {guestPendingDelete && (
        <div className="fixed inset-0 z-[60] flex items-center justify-center p-4 bg-black/60 backdrop-blur-sm">
          <div className="bg-white rounded-3xl max-w-md w-full p-6 sm:p-7 shadow-2xl border border-[#EAE8E2] space-y-4">
            <div className="flex items-start gap-3">
              <div className="w-10 h-10 rounded-2xl bg-rose-50 border border-rose-200 flex items-center justify-center shrink-0">
                <Trash2 className="w-5 h-5 text-rose-600" />
              </div>
              <div>
                <h3 className="font-serif text-lg font-semibold text-[#19201E]">
                  Konfirmasi Hapus Data Tamu
                </h3>
                <p className="text-xs text-neutral-600 mt-1 leading-relaxed">
                  Anda yakin ingin menghapus data tamu <strong>{guestPendingDelete.name}</strong> ({guestPendingDelete.email}) secara permanen?
                </p>
              </div>
            </div>

            <div className="p-3.5 bg-[#FAF8F5] rounded-2xl border border-[#EBE3D5] text-[11px] text-neutral-600 space-y-1">
              <p>• ID / UID: <span className="font-mono font-semibold text-neutral-900">{guestPendingDelete.id}</span></p>
              <p>• Status: <strong>{guestPendingDelete.isRegisteredAccount ? 'Akun Guest Terdaftar' : 'Data Tamu via Booking'}</strong></p>
              <p>• Dampak: {guestPendingDelete.bookingCount} riwayat reservasi dan transaksi pembayaran terkait akan ikut terhapus.</p>
            </div>

            {deleteGuestError && (
              <p className="text-xs text-rose-600 bg-rose-50 border border-rose-200 px-3 py-2 rounded-xl">
                {deleteGuestError}
              </p>
            )}

            <div className="flex items-center justify-end gap-2 pt-2">
              <button
                type="button"
                disabled={isDeletingGuest}
                onClick={() => setGuestPendingDelete(null)}
                className="px-4 py-2 text-xs font-medium text-neutral-600 hover:bg-neutral-100 rounded-xl transition-colors"
              >
                Batal
              </button>
              <button
                type="button"
                disabled={isDeletingGuest}
                onClick={handleConfirmDeleteGuest}
                className="px-4 py-2 bg-rose-600 hover:bg-rose-700 text-white text-xs font-semibold rounded-xl transition-colors disabled:opacity-50 inline-flex items-center gap-1.5"
              >
                <Trash2 className="w-3.5 h-3.5" />
                <span>{isDeletingGuest ? 'Menghapus...' : 'Ya, Hapus Permanen'}</span>
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
