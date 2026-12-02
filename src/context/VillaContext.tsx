import React, { createContext, useContext, useState, useEffect, useCallback, useRef } from 'react';
import * as XLSX from 'xlsx';
import { useAuth } from './AuthContext';
import {
  Property,
  Unit,
  Booking,
  Payment,
  AuditLog,
  NotificationItem,
  BookingStatus,
  PaymentStatus,
  Review,
} from '../types';
import {
  INITIAL_PROPERTIES,
  INITIAL_UNITS,
  INITIAL_BOOKINGS,
  INITIAL_PAYMENTS,
  INITIAL_AUDIT_LOGS,
  INITIAL_NOTIFICATIONS,
  INITIAL_REVIEWS,
} from '../data/mockData';
import { formatIDR, formatDate } from '../utils/format';

export type MutationResult = {
  success: boolean;
  error?: string;
  offline?: boolean;
};

interface VillaContextType {
  properties: Property[];
  units: Unit[];
  bookings: Booking[];
  payments: Payment[];
  auditLogs: AuditLog[];
  notifications: NotificationItem[];
  dbSyncStatus: 'idle' | 'syncing' | 'synced' | 'offline' | 'error';
  dbSyncError: string | null;
  clearDbSyncError: () => void;
  refreshCatalog: () => Promise<void>;
  // Property management
  addProperty: (property: Omit<Property, 'id' | 'slug' | 'rating' | 'reviewCount'>) => Promise<MutationResult>;
  updateProperty: (id: string, updates: Partial<Property>) => Promise<MutationResult>;
  deleteProperty: (id: string) => Promise<MutationResult>;
  // Unit management
  addUnit: (unit: Omit<Unit, 'id' | 'propertyName' | 'propertyLocation'>) => Promise<MutationResult>;
  updateUnit: (id: string, updates: Partial<Unit>) => Promise<MutationResult>;
  deleteUnit: (id: string) => Promise<MutationResult>;
  // Booking management
  createBooking: (bookingData: {
    guestId: string;
    guestName: string;
    guestEmail: string;
    guestPhone: string;
    propertyId: string;
    unitId: string;
    checkIn: string;
    checkOut: string;
    numberOfGuests: number;
    notes?: string;
  }) => { success: boolean; booking?: Booking; error?: string };
  updateBookingStatus: (id: string, status: BookingStatus, actorName?: string) => Promise<MutationResult>;
  cancelBooking: (id: string, reason?: string) => Promise<MutationResult>;
  // Payment management
  processPayment: (
    bookingId: string,
    method: 'QRIS' | 'Bank Transfer' | 'Virtual Account' | 'E-Wallet',
    proofUrl?: string,
    providerLabel?: string
  ) => Promise<{ success: boolean; payment: Payment }>;
  verifyPayment: (paymentId: string, actorName?: string) => Promise<MutationResult>;
  rejectPayment: (paymentId: string, reason?: string) => Promise<MutationResult>;
  removeGuestOperationalData: (guestId: string, email: string) => void;
  // Availability & Concurrency control (Prevent double booking)
  checkAvailability: (
    unitId: string,
    checkIn: string,
    checkOut: string,
    excludeBookingId?: string
  ) => boolean;
  getUnitBookedDates: (unitId: string) => { checkIn: string; checkOut: string }[];
  // Reporting & Excel Export
  exportToExcel: (
    type: 'bookings' | 'revenue' | 'occupancy' | 'guests' | 'payments',
    dateRange?: { start?: string; end?: string }
  ) => void;
  // Notifications
  markNotificationAsRead: (id: string) => void;
  // Reviews & Ratings
  reviews: Review[];
  addReview: (reviewData: {
    propertyId: string;
    propertyName: string;
    unitId?: string;
    unitName?: string;
    guestId: string;
    guestName: string;
    guestAvatar?: string;
    rating: number;
    comment: string;
    bookingId?: string;
  }) => { success: boolean; review?: Review; error?: string };
  getPropertyReviews: (propertyId: string) => Review[];
  getUnitReviews: (unitId: string) => Review[];
}

const VillaContext = createContext<VillaContextType | undefined>(undefined);

const normalizeImageUrl = (url: string): string =>
  typeof url === 'string' ? url.replace(/^\/src\/assets\/images\//, '/images/') : url;

const normalizeImages = (imgs?: string[]): string[] =>
  Array.isArray(imgs) ? imgs.filter((img): img is string => typeof img === 'string' && Boolean(img.trim())).map(normalizeImageUrl) : [];

const safeStorageSet = (key: string, value: string) => {
  try {
    localStorage.setItem(key, value);
  } catch {
    // Ignore storage quota or private-mode errors
  }
};

const toSafeErrorText = (err: unknown, fallback: string): string => {
  if (typeof err === 'string' && err.trim()) return err.trim();
  if (err && typeof err === 'object') {
    const maybeMessage = (err as Record<string, unknown>).message;
    if (typeof maybeMessage === 'string' && maybeMessage.trim()) return maybeMessage.trim();
  }
  return fallback;
};

const isPlainObject = <T = Record<string, any>>(v: unknown): v is T =>
  Boolean(v && typeof v === 'object' && !Array.isArray(v));

const sanitizeBookings = (items: unknown[]): Booking[] =>
  items.filter(isPlainObject).map((raw) => {
    const b = raw as Booking;
    const isBookingConfirmed =
      b.bookingStatus === 'Confirmed' ||
      b.bookingStatus === 'CheckedIn' ||
      b.bookingStatus === 'CheckedOut';
    const isUnpaid =
      b.paymentStatus === 'Waiting Payment' ||
      b.paymentStatus === 'Waiting Verification' ||
      b.paymentStatus === 'Pending';
    return {
      ...b,
      id: typeof b.id === 'string' ? b.id : String(b.id ?? ''),
      guestId: typeof b.guestId === 'string' ? b.guestId : String(b.guestId ?? ''),
      guestName: typeof b.guestName === 'string' ? b.guestName : 'Tamu',
      guestEmail: typeof b.guestEmail === 'string' ? b.guestEmail : '',
      guestPhone: typeof b.guestPhone === 'string' ? b.guestPhone : '',
      propertyId: typeof b.propertyId === 'string' ? b.propertyId : '',
      propertyName: typeof b.propertyName === 'string' ? b.propertyName : 'Villaré Villa',
      unitId: typeof b.unitId === 'string' ? b.unitId : '',
      unitName: typeof b.unitName === 'string' ? b.unitName : 'Unit Villa',
      checkIn: typeof b.checkIn === 'string' ? b.checkIn : '',
      checkOut: typeof b.checkOut === 'string' ? b.checkOut : '',
      totalNights: Number.isFinite(Number(b.totalNights)) ? Number(b.totalNights) : 1,
      totalPrice: Number.isFinite(Number(b.totalPrice)) ? Number(b.totalPrice) : 0,
      createdAt: typeof b.createdAt === 'string' ? b.createdAt : '',
      updatedAt: typeof b.updatedAt === 'string' ? b.updatedAt : '',
      ...(isBookingConfirmed && isUnpaid
        ? {
            paymentStatus: 'Paid' as PaymentStatus,
            paymentMethod: b.paymentMethod || 'Bank Transfer',
          }
        : {}),
    };
  });

const sanitizePayments = (items: unknown[], confirmedBookingIds?: Set<string>): Payment[] =>
  items.filter(isPlainObject).map((raw) => {
    const p = raw as Payment;
    const shouldAutoVerify =
      confirmedBookingIds?.has(p.bookingId) &&
      (p.status === 'Waiting Payment' ||
        p.status === 'Waiting Verification' ||
        p.status === 'Pending');
    return {
      ...p,
      id: typeof p.id === 'string' ? p.id : String(p.id ?? ''),
      bookingId: typeof p.bookingId === 'string' ? p.bookingId : String(p.bookingId ?? ''),
      guestId: typeof p.guestId === 'string' ? p.guestId : String(p.guestId ?? ''),
      guestName: typeof p.guestName === 'string' ? p.guestName : 'Tamu',
      amount: Number.isFinite(Number(p.amount)) ? Number(p.amount) : 0,
      method: (typeof p.method === 'string' && p.method ? p.method : 'QRIS') as Payment['method'],
      transactionTime: typeof p.transactionTime === 'string' ? p.transactionTime : '',
      ...(shouldAutoVerify
        ? {
            status: 'Paid' as PaymentStatus,
            verifiedAt: p.verifiedAt || new Date().toISOString(),
          }
        : {}),
    };
  });

const sanitizeNotifications = (items: unknown[]): NotificationItem[] =>
  items.filter(isPlainObject).map((raw, idx) => {
    const n = raw as NotificationItem;
    const type = n.type === 'booking' || n.type === 'payment' || n.type === 'system' ? n.type : 'system';
    return {
      ...n,
      id: typeof n.id === 'string' && n.id ? n.id : `notif-${idx}`,
      title: typeof n.title === 'string' ? n.title : 'Notifikasi',
      message: typeof n.message === 'string' ? n.message : '',
      type,
      timestamp: typeof n.timestamp === 'string' ? n.timestamp : '',
      read: Boolean(n.read),
      link: typeof n.link === 'string' && n.link ? n.link : undefined,
    };
  });

export const VillaProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const { token, user, refreshAuthToken } = useAuth();
  const [publicBookedRanges, setPublicBookedRanges] = useState<
    { unitId: string; checkIn: string; checkOut: string }[]
  >([]);
  const [dbSyncStatus, setDbSyncStatus] = useState<'idle' | 'syncing' | 'synced' | 'offline' | 'error'>('idle');
  const [dbSyncError, setDbSyncError] = useState<string | null>(null);
  const isFetchingRef = useRef(false);
  const pendingRefreshRef = useRef(false);
  const inFlightMutationsRef = useRef(0);
  const mutationEpochRef = useRef(0);

  const clearDbSyncError = useCallback(() => setDbSyncError(null), []);
  const [properties, setProperties] = useState<Property[]>(() => {
    const saved = localStorage.getItem('villare_properties');
    if (saved) {
      try {
        const parsed = JSON.parse(saved);
        if (Array.isArray(parsed) && parsed.length > 0) {
          const valid = (parsed as unknown[]).filter(isPlainObject<Property>).map((p: Property, idx: number) => {
            const imgs = normalizeImages(p.images);
            if (imgs.length === 0) {
              const matched = INITIAL_PROPERTIES.find((ip) => ip.id === p.id) || INITIAL_PROPERTIES[idx];
              return { ...p, images: matched?.images || ['/images/villa_puncak_view_1790904213657.jpg'] };
            }
            return { ...p, images: imgs };
          });
          if (valid.length > 0) return valid;
        }
      } catch (err) {
        console.error('Error parsing villare_properties:', err);
      }
    }
    return INITIAL_PROPERTIES;
  });

  const [units, setUnits] = useState<Unit[]>(() => {
    const saved = localStorage.getItem('villare_units');
    if (saved) {
      try {
        const parsed = JSON.parse(saved);
        if (Array.isArray(parsed) && parsed.length > 0) {
          // Verify and synchronize images with rich distinct villa photos
          const valid = (parsed as unknown[]).filter(isPlainObject<Unit>).map((u: Unit, idx: number) => {
            const matchedInitial = INITIAL_UNITS.find((iu) => iu.id === u.id) || INITIAL_UNITS[idx];
            const imgs = normalizeImages(u.images);
            // If unit has no images, or if it was an initial unit whose photos should be enriched
            if (imgs.length === 0 || (matchedInitial && imgs.length === 1 && imgs[0] === '/images/hero_bogor_luxury_villa_1790733690294.jpg')) {
              return {
                ...u,
                images: matchedInitial?.images || ['/images/villa_puncak_view_1790904213657.jpg'],
              };
            }
            return { ...u, images: imgs };
          });
          if (valid.length > 0) return valid;
        }
      } catch (err) {
        console.error('Error parsing villare_units:', err);
      }
    }
    return INITIAL_UNITS;
  });

  const [bookings, setBookings] = useState<Booking[]>(() => {
    const saved = localStorage.getItem('villare_bookings');
    if (saved) {
      try {
        const parsed = JSON.parse(saved);
        if (Array.isArray(parsed)) {
          return sanitizeBookings(parsed);
        }
      } catch (err) {
        console.error('Error parsing villare_bookings:', err);
      }
    }
    return INITIAL_BOOKINGS;
  });

  const [payments, setPayments] = useState<Payment[]>(() => {
    const saved = localStorage.getItem('villare_payments');
    if (saved) {
      try {
        const parsed = JSON.parse(saved);
        if (Array.isArray(parsed)) {
          const savedBookingsRaw = localStorage.getItem('villare_bookings');
          let confirmedBookingIds = new Set<string>();
          if (savedBookingsRaw) {
            try {
              const parsedBookings = JSON.parse(savedBookingsRaw);
              if (Array.isArray(parsedBookings)) {
                confirmedBookingIds = new Set(
                  (parsedBookings as unknown[])
                    .filter(isPlainObject<Booking>)
                    .filter(
                      (b: Booking) =>
                        b.bookingStatus === 'Confirmed' ||
                        b.bookingStatus === 'CheckedIn' ||
                        b.bookingStatus === 'CheckedOut' ||
                        b.paymentStatus === 'Paid'
                    )
                    .map((b: Booking) => b.id)
                );
              }
            } catch {
              // ignore secondary parse error
            }
          }
          return sanitizePayments(parsed, confirmedBookingIds);
        }
      } catch (err) {
        console.error('Error parsing villare_payments:', err);
      }
    }
    return INITIAL_PAYMENTS;
  });

  const [auditLogs, setAuditLogs] = useState<AuditLog[]>(() => {
    try {
      const saved = localStorage.getItem('villare_audit_logs');
      if (saved) {
        const parsed = JSON.parse(saved);
        if (Array.isArray(parsed)) return parsed.filter(isPlainObject) as AuditLog[];
      }
    } catch {
      // ignore corrupted audit logs
    }
    return INITIAL_AUDIT_LOGS;
  });

  const [notifications, setNotifications] = useState<NotificationItem[]>(() => {
    try {
      const saved = localStorage.getItem('villare_notifications');
      if (saved) {
        const parsed = JSON.parse(saved);
        if (Array.isArray(parsed)) return sanitizeNotifications(parsed);
      }
    } catch {
      // ignore corrupted notifications
    }
    return INITIAL_NOTIFICATIONS;
  });

  const [reviews, setReviews] = useState<Review[]>(() => {
    const saved = localStorage.getItem('villare_reviews');
    if (saved) {
      try {
        const parsed = JSON.parse(saved);
        if (Array.isArray(parsed) && parsed.length > 0) {
          const valid = parsed.filter(isPlainObject) as Review[];
          if (valid.length > 0) return valid;
        }
      } catch {
        // fallback
      }
    }
    return INITIAL_REVIEWS;
  });

  // LocalStorage sync
  useEffect(() => {
    safeStorageSet('villare_properties', JSON.stringify(properties));
  }, [properties]);

  useEffect(() => {
    safeStorageSet('villare_units', JSON.stringify(units));
  }, [units]);

  useEffect(() => {
    safeStorageSet('villare_bookings', JSON.stringify(bookings));
  }, [bookings]);

  useEffect(() => {
    safeStorageSet('villare_payments', JSON.stringify(payments));
  }, [payments]);

  useEffect(() => {
    safeStorageSet('villare_audit_logs', JSON.stringify(auditLogs));
  }, [auditLogs]);

  useEffect(() => {
    safeStorageSet('villare_notifications', JSON.stringify(notifications));
  }, [notifications]);

  useEffect(() => {
    safeStorageSet('villare_reviews', JSON.stringify(reviews));
  }, [reviews]);

  const addAuditLog = (action: string, entity: string, user: string, details: string) => {
    const newLog: AuditLog = {
      id: `log-${Date.now()}`,
      action,
      entity,
      user,
      timestamp: new Date().toISOString(),
      details,
    };
    setAuditLogs((prev) => [newLog, ...prev]);
  };

  const addNotification = (
    title: string,
    message: string,
    type: 'booking' | 'payment' | 'system',
    link?: string
  ) => {
    const newNotif: NotificationItem = {
      id: `notif-${Date.now()}`,
      title,
      message,
      type,
      timestamp: new Date().toISOString(),
      read: false,
      link,
    };
    setNotifications((prev) => [newNotif, ...prev]);
  };

  // Sync with Cloud SQL backend on mount, auth change, tab focus, and background interval
  const refreshFromServer = useCallback(
    async (opts?: { force?: boolean }) => {
      if (isFetchingRef.current) {
        if (opts?.force) {
          pendingRefreshRef.current = true;
        }
        return;
      }

      // Skip background poll while an optimistic mutation is still in flight
      if (!opts?.force && inFlightMutationsRef.current > 0) {
        return;
      }

      isFetchingRef.current = true;
      const startEpoch = mutationEpochRef.current;

      try {
        const catRes = await fetch('/api/catalog', {
          cache: 'no-store',
          headers: {
            Accept: 'application/json',
            'Cache-Control': 'no-cache',
            Pragma: 'no-cache',
          },
        });
        const catType = catRes.headers.get('content-type') || '';

        if (catRes.status === 404 || !catType.includes('application/json')) {
          setDbSyncStatus('offline');
          setDbSyncError(null);
          return;
        }

        if (catRes.ok) {
          const catJson = await catRes.json().catch(() => null);
          if (catJson?.success) {
            setDbSyncStatus('synced');
            setDbSyncError(null);

            // Do not overwrite newer local optimistic mutations that occurred during fetch
            if (startEpoch === mutationEpochRef.current && inFlightMutationsRef.current === 0) {
              if (Array.isArray(catJson.properties)) {
                setProperties(
                  catJson.properties.filter(isPlainObject).map((p: Property) => ({
                    ...p,
                    images: normalizeImages(p.images),
                  }))
                );
              }
              if (Array.isArray(catJson.units)) {
                setUnits(
                  catJson.units.filter(isPlainObject).map((u: Unit) => ({
                    ...u,
                    images: normalizeImages(u.images),
                  }))
                );
              }
              if (Array.isArray(catJson.reviews)) {
                setReviews(catJson.reviews.filter(isPlainObject) as Review[]);
              }
              if (Array.isArray(catJson.bookedRanges)) {
                setPublicBookedRanges(catJson.bookedRanges.filter(isPlainObject));
              }
            }
          }
        } else {
          const errJson = await catRes.json().catch(() => null);
          if (errJson?.error?.code === 'NOT_FOUND') {
            setDbSyncStatus('offline');
            setDbSyncError(null);
            return;
          }
          setDbSyncStatus('error');
        }

        if (token) {
          let activeToken = token;
          let opRes = await fetch('/api/operational-state', {
            cache: 'no-store',
            headers: {
              Authorization: `Bearer ${activeToken}`,
              Accept: 'application/json',
              'Cache-Control': 'no-cache',
              Pragma: 'no-cache',
            },
          });
          if (opRes.status === 401) {
            const refreshed = await refreshAuthToken();
            if (refreshed && refreshed !== activeToken) {
              activeToken = refreshed;
              opRes = await fetch('/api/operational-state', {
                cache: 'no-store',
                headers: {
                  Authorization: `Bearer ${activeToken}`,
                  Accept: 'application/json',
                  'Cache-Control': 'no-cache',
                  Pragma: 'no-cache',
                },
              });
            }
          }
          const opType = opRes.headers.get('content-type') || '';
          if (
            opRes.ok &&
            opType.includes('application/json') &&
            startEpoch === mutationEpochRef.current &&
            inFlightMutationsRef.current === 0
          ) {
            const opJson = await opRes.json().catch(() => null);
            if (opJson?.success) {
              if (Array.isArray(opJson.bookings)) setBookings(sanitizeBookings(opJson.bookings));
              if (Array.isArray(opJson.payments)) setPayments(sanitizePayments(opJson.payments));
              if (Array.isArray(opJson.notifications)) setNotifications(sanitizeNotifications(opJson.notifications));
              if (Array.isArray(opJson.auditLogs) && user?.role === 'OWNER') {
                setAuditLogs(opJson.auditLogs.filter(isPlainObject) as AuditLog[]);
              }
            }
          }
        }
      } catch {
        setDbSyncStatus('offline');
      } finally {
        isFetchingRef.current = false;
        if (pendingRefreshRef.current) {
          pendingRefreshRef.current = false;
          void refreshFromServer({ force: true });
        }
      }
    },
    [token, user?.role, refreshAuthToken]
  );

  const refreshCatalog = useCallback(async () => {
    await refreshFromServer({ force: true });
  }, [refreshFromServer]);

  useEffect(() => {
    void refreshFromServer({ force: true });
  }, [refreshFromServer]);

  useEffect(() => {
    const handleVisibilityOrFocus = () => {
      if (document.visibilityState === 'visible') {
        void refreshFromServer({ force: true });
      }
    };
    const handleOnline = () => {
      void refreshFromServer({ force: true });
    };
    window.addEventListener('focus', handleVisibilityOrFocus);
    window.addEventListener('online', handleOnline);
    document.addEventListener('visibilitychange', handleVisibilityOrFocus);
    const intervalId = window.setInterval(() => {
      if (document.visibilityState === 'visible') {
        void refreshFromServer();
      }
    }, 8000);

    return () => {
      window.removeEventListener('focus', handleVisibilityOrFocus);
      window.removeEventListener('online', handleOnline);
      document.removeEventListener('visibilitychange', handleVisibilityOrFocus);
      window.clearInterval(intervalId);
    };
  }, [refreshFromServer]);

  const apiMutate = useCallback(
    async (
      url: string,
      method: string,
      body?: unknown
    ): Promise<{ ok: boolean; data?: any; offline?: boolean; error?: string }> => {
      let activeToken = token;
      if (!activeToken) {
        activeToken = await refreshAuthToken();
      }
      if (!activeToken) {
        const msg = 'Sesi login tidak aktif. Silakan login ulang agar perubahan tersimpan ke database.';
        setDbSyncStatus('error');
        setDbSyncError(msg);
        return { ok: false, error: msg };
      }

      inFlightMutationsRef.current += 1;
      mutationEpochRef.current += 1;
      setDbSyncStatus('syncing');

      try {
        let res = await fetch(url, {
          method,
          cache: 'no-store',
          headers: {
            'Content-Type': 'application/json',
            Authorization: `Bearer ${activeToken}`,
            Accept: 'application/json',
          },
          body: body !== undefined ? JSON.stringify(body) : undefined,
        });

        if (res.status === 401) {
          const refreshed = await refreshAuthToken();
          if (refreshed && refreshed !== activeToken) {
            activeToken = refreshed;
            res = await fetch(url, {
              method,
              cache: 'no-store',
              headers: {
                'Content-Type': 'application/json',
                Authorization: `Bearer ${activeToken}`,
                Accept: 'application/json',
              },
              body: body !== undefined ? JSON.stringify(body) : undefined,
            });
          }
        }

        const ct = res.headers.get('content-type') || '';
        const data = ct.includes('application/json') ? await res.json().catch(() => null) : null;
        const isStaticNotFound =
          !ct.includes('application/json') ||
          (res.status === 404 && (!data || data?.error?.code === 'NOT_FOUND'));

        if (isStaticNotFound) {
          const offlineMsg =
            'Server database (/api) tidak aktif di host ini (static hosting). Perubahan hanya tersimpan sementara di browser perangkat ini dan tidak tersinkron ke perangkat lain.';
          setDbSyncStatus('offline');
          setDbSyncError(null);
          return { ok: false, offline: true, error: offlineMsg };
        }

        if (!res.ok || !data?.success) {
          const fallbackMsg =
            res.status === 413
              ? 'Ukuran gambar terlalu besar untuk dikirim ke server. Gunakan foto lebih kecil.'
              : res.status === 401 || res.status === 403
              ? 'Akses ditolak atau sesi berakhir. Silakan login ulang sebagai Owner.'
              : `Gagal menyimpan ke database (HTTP ${res.status}).`;
          const errMsg = toSafeErrorText(data?.error, fallbackMsg);
          setDbSyncStatus('error');
          setDbSyncError(errMsg);
          return { ok: false, data, error: errMsg };
        }

        setDbSyncStatus('synced');
        setDbSyncError(null);
        return { ok: true, data };
      } catch {
        const netMsg =
          'Koneksi ke server database gagal. Periksa jaringan internet atau pastikan server aplikasi berjalan.';
        setDbSyncStatus('offline');
        setDbSyncError(netMsg);
        return { ok: false, offline: true, error: netMsg };
      } finally {
        inFlightMutationsRef.current = Math.max(0, inFlightMutationsRef.current - 1);
        mutationEpochRef.current += 1;
      }
    },
    [token, refreshAuthToken]
  );

  // Property Actions
  const addProperty = async (
    data: Omit<Property, 'id' | 'slug' | 'rating' | 'reviewCount'>
  ): Promise<MutationResult> => {
    const id = `prop-${Date.now()}`;
    const slug = data.name.toLowerCase().replace(/[^a-z0-9]+/g, '-');
    const newProp: Property = {
      ...data,
      id,
      slug,
      rating: 5.0,
      reviewCount: 0,
    };
    setProperties((prev) => [newProp, ...prev]);
    addAuditLog('CREATE_PROPERTY', `Property ${newProp.name}`, 'Owner', `Menambahkan properti ${newProp.name}`);
    const result = await apiMutate('/api/properties', 'POST', { ...data, id });
    if (result.ok && result.data?.property) {
      setProperties((prev) => prev.map((p) => (p.id === id ? result.data.property : p)));
      void refreshFromServer({ force: true });
      return { success: true };
    }
    if (!result.offline) {
      void refreshFromServer({ force: true });
    }
    return { success: false, error: result.error, offline: result.offline };
  };

  const updateProperty = async (id: string, updates: Partial<Property>): Promise<MutationResult> => {
    setProperties((prev) =>
      prev.map((p) => (p.id === id ? { ...p, ...updates } : p))
    );
    if (typeof updates.name === 'string' || typeof updates.location === 'string') {
      setUnits((prev) =>
        prev.map((u) =>
          u.propertyId === id
            ? {
                ...u,
                ...(typeof updates.name === 'string' ? { propertyName: updates.name } : {}),
                ...(typeof updates.location === 'string' ? { propertyLocation: updates.location } : {}),
              }
            : u
        )
      );
    }
    addAuditLog('UPDATE_PROPERTY', `Property #${id}`, 'Owner', 'Memperbarui data properti');
    const result = await apiMutate(`/api/properties/${encodeURIComponent(id)}`, 'PATCH', updates);
    if (result.ok && result.data?.property) {
      setProperties((prev) => prev.map((p) => (p.id === id ? result.data.property : p)));
      void refreshFromServer({ force: true });
      return { success: true };
    }
    if (!result.offline) {
      void refreshFromServer({ force: true });
    }
    return { success: false, error: result.error, offline: result.offline };
  };

  const deleteProperty = async (id: string): Promise<MutationResult> => {
    setProperties((prev) => prev.filter((p) => p.id !== id));
    addAuditLog('DELETE_PROPERTY', `Property #${id}`, 'Owner', 'Menghapus properti');
    const result = await apiMutate(`/api/properties/${encodeURIComponent(id)}`, 'DELETE');
    if (result.ok) {
      void refreshFromServer({ force: true });
      return { success: true };
    }
    if (!result.offline) {
      void refreshFromServer({ force: true });
    }
    return { success: false, error: result.error, offline: result.offline };
  };

  // Unit Actions
  const addUnit = async (
    data: Omit<Unit, 'id' | 'propertyName' | 'propertyLocation'>
  ): Promise<MutationResult> => {
    const id = `unit-${Date.now()}`;
    const prop = properties.find((p) => p.id === data.propertyId);
    const validImages = Array.isArray(data.images) && data.images.filter(Boolean).length > 0
      ? normalizeImages(data.images)
      : (prop?.images && prop.images.length > 0 ? prop.images : ['/images/villa_puncak_view_1790904213657.jpg']);

    const newUnit: Unit = {
      ...data,
      id,
      propertyName: prop?.name || 'Villaré Villa',
      propertyLocation: prop?.location || 'Bogor',
      images: validImages,
    };
    setUnits((prev) => [newUnit, ...prev]);
    addAuditLog('CREATE_UNIT', `Unit ${newUnit.name}`, 'Owner', `Menambahkan unit di ${newUnit.propertyName}`);
    const result = await apiMutate('/api/units', 'POST', { ...data, id, images: validImages });
    if (result.ok && result.data?.unit) {
      setUnits((prev) => prev.map((u) => (u.id === id ? result.data.unit : u)));
      void refreshFromServer({ force: true });
      return { success: true };
    }
    if (!result.offline) {
      void refreshFromServer({ force: true });
    }
    return { success: false, error: result.error, offline: result.offline };
  };

  const updateUnit = async (id: string, updates: Partial<Unit>): Promise<MutationResult> => {
    const targetProp =
      typeof updates.propertyId === 'string'
        ? properties.find((p) => p.id === updates.propertyId)
        : undefined;

    setUnits((prev) =>
      prev.map((u) => {
        if (u.id !== id) return u;
        let finalImages = u.images;
        if (updates.images !== undefined) {
          const filtered = normalizeImages(updates.images);
          if (filtered.length > 0) {
            finalImages = filtered;
          }
        }
        return {
          ...u,
          ...updates,
          ...(targetProp
            ? { propertyName: targetProp.name, propertyLocation: targetProp.location }
            : {}),
          images: finalImages && finalImages.length > 0 ? finalImages : ['/images/villa_puncak_view_1790904213657.jpg'],
        };
      })
    );
    addAuditLog('UPDATE_UNIT', `Unit #${id}`, 'Owner', 'Memperbarui data unit');
    const result = await apiMutate(`/api/units/${encodeURIComponent(id)}`, 'PATCH', updates);
    if (result.ok && result.data?.unit) {
      setUnits((prev) => prev.map((u) => (u.id === id ? result.data.unit : u)));
      void refreshFromServer({ force: true });
      return { success: true };
    }
    if (!result.offline) {
      void refreshFromServer({ force: true });
    }
    return { success: false, error: result.error, offline: result.offline };
  };

  const deleteUnit = async (id: string): Promise<MutationResult> => {
    setUnits((prev) => prev.filter((u) => u.id !== id));
    addAuditLog('DELETE_UNIT', `Unit #${id}`, 'Owner', 'Menghapus unit');
    const result = await apiMutate(`/api/units/${encodeURIComponent(id)}`, 'DELETE');
    if (result.ok) {
      void refreshFromServer({ force: true });
      return { success: true };
    }
    if (!result.offline) {
      void refreshFromServer({ force: true });
    }
    return { success: false, error: result.error, offline: result.offline };
  };

  // Availability Check to strictly prevent double booking
  const checkAvailability = (
    unitId: string,
    checkIn: string,
    checkOut: string,
    excludeBookingId?: string
  ): boolean => {
    const start = new Date(checkIn).getTime();
    const end = new Date(checkOut).getTime();

    if (start >= end) return false;

    const conflicting = bookings.some((b) => {
      if (b.unitId !== unitId) return false;
      if (excludeBookingId && b.id === excludeBookingId) return false;
      if (b.bookingStatus === 'Cancelled' || b.bookingStatus === 'Rejected') return false;
      if (b.paymentStatus === 'Expired' || b.paymentStatus === 'Failed') return false;

      const bStart = new Date(b.checkIn).getTime();
      const bEnd = new Date(b.checkOut).getTime();
      return start < bEnd && end > bStart;
    });

    if (conflicting) return false;

    if (!excludeBookingId && publicBookedRanges.length > 0) {
      const publicConflict = publicBookedRanges.some((r) => {
        if (r.unitId !== unitId) return false;
        const bStart = new Date(r.checkIn).getTime();
        const bEnd = new Date(r.checkOut).getTime();
        return start < bEnd && end > bStart;
      });
      if (publicConflict) return false;
    }

    return true;
  };

  const getUnitBookedDates = (unitId: string) => {
    const ownRanges = bookings
      .filter(
        (b) =>
          b.unitId === unitId &&
          b.bookingStatus !== 'Cancelled' &&
          b.bookingStatus !== 'Rejected' &&
          b.paymentStatus !== 'Expired' &&
          b.paymentStatus !== 'Failed'
      )
      .map((b) => ({ checkIn: b.checkIn, checkOut: b.checkOut }));

    const merged = [...ownRanges];
    for (const r of publicBookedRanges) {
      if (
        r.unitId === unitId &&
        !merged.some((m) => m.checkIn === r.checkIn && m.checkOut === r.checkOut)
      ) {
        merged.push({ checkIn: r.checkIn, checkOut: r.checkOut });
      }
    }
    return merged;
  };

  // Booking Actions
  const createBooking = (data: {
    guestId: string;
    guestName: string;
    guestEmail: string;
    guestPhone: string;
    propertyId: string;
    unitId: string;
    checkIn: string;
    checkOut: string;
    numberOfGuests: number;
    notes?: string;
  }) => {
    // 1. Verify availability
    const isAvailable = checkAvailability(data.unitId, data.checkIn, data.checkOut);
    if (!isAvailable) {
      return {
        success: false,
        error: 'Unit ini sudah terisi pada tanggal yang Anda pilih. Silakan pilih tanggal lain atau unit lainnya.',
      };
    }

    const prop = properties.find((p) => p.id === data.propertyId);
    const unit = units.find((u) => u.id === data.unitId);

    if (!unit) {
      return { success: false, error: 'Unit villa tidak ditemukan.' };
    }

    // 2. Re-calculate price strictly on the backend/service layer
    const start = new Date(data.checkIn);
    const end = new Date(data.checkOut);
    const nights = Math.max(1, Math.ceil((end.getTime() - start.getTime()) / (1000 * 60 * 60 * 24)));
    const pricePerNight = unit.price;
    const subtotal = pricePerNight * nights;
    const discount = nights >= 3 ? Math.round(subtotal * 0.05) : 0; // 5% discount for 3+ nights
    const additionalFee = 150000; // Cleaning & Hospitality Service fee
    const totalPrice = subtotal - discount + additionalFee;

    const bookingId = `VL-${new Date().getFullYear()}-${Math.floor(100000 + Math.random() * 900000)}`;

    const newBooking: Booking = {
      id: bookingId,
      guestId: data.guestId,
      guestName: data.guestName,
      guestEmail: data.guestEmail,
      guestPhone: data.guestPhone,
      propertyId: data.propertyId,
      propertyName: prop?.name || 'Villaré Villa',
      unitId: data.unitId,
      unitName: unit.name,
      checkIn: data.checkIn,
      checkOut: data.checkOut,
      numberOfGuests: data.numberOfGuests,
      pricePerNight,
      totalNights: nights,
      subtotal,
      discount,
      additionalFee,
      totalPrice,
      bookingStatus: 'Pending',
      paymentStatus: 'Waiting Payment',
      notes: data.notes,
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
    };

    setBookings((prev) => [newBooking, ...prev]);

    // Create preliminary payment record
    const paymentId = `pay-${Date.now()}`;
    const newPayment: Payment = {
      id: paymentId,
      bookingId: newBooking.id,
      guestId: data.guestId,
      guestName: data.guestName,
      amount: totalPrice,
      method: 'QRIS',
      status: 'Waiting Payment',
      transactionTime: new Date().toISOString(),
    };
    setPayments((prev) => [newPayment, ...prev]);

    addAuditLog('CREATE_BOOKING', `Booking #${newBooking.id}`, data.guestName, `Membuat pemesanan baru di ${newBooking.unitName}`);
    addNotification('Pemesanan Baru Masuk', `${data.guestName} memesan ${newBooking.unitName} (${newBooking.checkIn} s/d ${newBooking.checkOut})`, 'booking', `/owner/bookings`);

    void apiMutate('/api/bookings', 'POST', {
      ...data,
      id: bookingId,
      paymentId,
    }).then((result) => {
      if (result.ok && result.data) {
        if (result.data.booking) {
          setBookings((prev) => prev.map((b) => (b.id === bookingId ? result.data.booking : b)));
        }
        if (result.data.payment) {
          setPayments((prev) => prev.map((p) => (p.id === paymentId ? result.data.payment : p)));
        }
        void refreshFromServer({ force: true });
      }
    });

    return { success: true, booking: newBooking };
  };

  const updateBookingStatus = async (
    id: string,
    status: BookingStatus,
    actorName = 'Owner'
  ): Promise<MutationResult> => {
    const now = new Date().toISOString();
    const targetBooking = bookings.find((b) => b.id === id);
    const matchingPayment = payments.find((p) => p.bookingId === id);

    const isConfirmingStay =
      status === 'Confirmed' || status === 'CheckedIn' || status === 'CheckedOut';
    const isCurrentlyWaitingPayment =
      targetBooking &&
      (targetBooking.paymentStatus === 'Waiting Payment' ||
        targetBooking.paymentStatus === 'Waiting Verification' ||
        targetBooking.paymentStatus === 'Pending');
    const shouldMarkPaid = Boolean(isConfirmingStay && isCurrentlyWaitingPayment);

    setBookings((prev) =>
      prev.map((b) => {
        if (b.id !== id) return b;
        const canAutoPay =
          isConfirmingStay &&
          (b.paymentStatus === 'Waiting Payment' ||
            b.paymentStatus === 'Waiting Verification' ||
            b.paymentStatus === 'Pending');
        return {
          ...b,
          bookingStatus: status,
          ...(canAutoPay
            ? {
                paymentStatus: 'Paid' as PaymentStatus,
                paymentMethod: b.paymentMethod || matchingPayment?.method || 'Bank Transfer',
              }
            : {}),
          updatedAt: now,
        };
      })
    );

    if (shouldMarkPaid && targetBooking) {
      setPayments((prev) => {
        const exists = prev.some((p) => p.bookingId === id);
        if (exists) {
          return prev.map((p) =>
            p.bookingId === id && p.status !== 'Paid'
              ? {
                  ...p,
                  status: 'Paid' as PaymentStatus,
                  verifiedAt: p.verifiedAt || now,
                  notes: p.notes || 'Pembayaran dikonfirmasi oleh Owner',
                }
              : p
          );
        }

        const validMethods: Payment['method'][] = ['QRIS', 'Bank Transfer', 'Virtual Account', 'E-Wallet'];
        const method: Payment['method'] = validMethods.includes(
          targetBooking.paymentMethod as Payment['method']
        )
          ? (targetBooking.paymentMethod as Payment['method'])
          : 'Bank Transfer';

        const newPayment: Payment = {
          id: `pay-${Date.now()}`,
          bookingId: targetBooking.id,
          guestId: targetBooking.guestId,
          guestName: targetBooking.guestName,
          amount: targetBooking.totalPrice,
          method,
          provider:
            method === 'QRIS'
              ? 'Villaré QRIS Merchant #98721'
              : method === 'Bank Transfer'
              ? 'BCA Manual Transfer'
              : method,
          status: 'Paid',
          transactionTime: now,
          verifiedAt: now,
          notes: 'Pembayaran dikonfirmasi oleh Owner',
        };
        return [newPayment, ...prev];
      });

      addAuditLog(
        'UPDATE_BOOKING_STATUS',
        `Booking #${id}`,
        actorName,
        `Mengonfirmasi booking menjadi ${status} dan mengubah status pembayaran menjadi Paid`
      );
      addNotification(
        'Booking Dikonfirmasi & Pembayaran Lunas',
        `Booking #${id} telah dikonfirmasi oleh ${actorName} dan status pembayaran diperbarui menjadi Paid.`,
        'payment',
        `/invoices/${id}`
      );
    } else {
      addAuditLog('UPDATE_BOOKING_STATUS', `Booking #${id}`, actorName, `Mengubah status booking menjadi ${status}`);
      addNotification('Status Booking Diperbarui', `Booking #${id} diubah statusnya menjadi ${status}`, 'booking', '/owner/bookings');
    }

    const result = await apiMutate(`/api/bookings/${encodeURIComponent(id)}/status`, 'PATCH', {
      status,
      actorName,
    });
    if (result.ok && result.data) {
      if (result.data.booking) {
        setBookings((prev) => prev.map((b) => (b.id === id ? result.data.booking : b)));
      }
      if (result.data.payment) {
        setPayments((prev) => {
          const exists = prev.some((p) => p.id === result.data.payment.id);
          return exists
            ? prev.map((p) => (p.id === result.data.payment.id ? result.data.payment : p))
            : [result.data.payment, ...prev];
        });
      }
      void refreshFromServer({ force: true });
      return { success: true };
    }
    return { success: false, error: result.error, offline: result.offline };
  };

  const cancelBooking = async (id: string, reason?: string): Promise<MutationResult> => {
    setBookings((prev) =>
      prev.map((b) =>
        b.id === id
          ? {
              ...b,
              bookingStatus: 'Cancelled',
              paymentStatus: b.paymentStatus === 'Paid' ? 'Refunded' : 'Expired',
              updatedAt: new Date().toISOString(),
            }
          : b
      )
    );
    addAuditLog('CANCEL_BOOKING', `Booking #${id}`, 'Guest / Owner', `Pembatalan booking. Alasan: ${reason || 'Tidak disebutkan'}`);
    const result = await apiMutate(`/api/bookings/${encodeURIComponent(id)}/cancel`, 'POST', { reason });
    if (result.ok) {
      void refreshFromServer({ force: true });
      return { success: true };
    }
    return { success: false, error: result.error, offline: result.offline };
  };

  // Payment processing - User submits payment/transfer proof
  const processPayment = async (
    bookingId: string,
    method: 'QRIS' | 'Bank Transfer' | 'Virtual Account' | 'E-Wallet',
    proofUrl?: string,
    providerLabel?: string
  ): Promise<{ success: boolean; payment: Payment }> => {
    const booking = bookings.find((b) => b.id === bookingId);
    if (!booking) {
      throw new Error('Booking tidak ditemukan.');
    }

    const resolvedProvider =
      typeof providerLabel === 'string' && providerLabel.trim()
        ? providerLabel.trim()
        : method === 'QRIS'
        ? 'Villaré QRIS Merchant #98721'
        : method === 'Bank Transfer'
        ? 'BCA Manual Transfer'
        : method;

    const status: PaymentStatus = 'Waiting Verification';
    const paymentId = `pay-${Date.now()}`;
    const payment: Payment = {
      id: paymentId,
      bookingId,
      guestId: booking.guestId,
      guestName: booking.guestName,
      amount: booking.totalPrice,
      method,
      provider: resolvedProvider,
      status,
      proofUrl,
      transactionTime: new Date().toISOString(),
      verifiedAt: undefined,
    };

    setPayments((prev) => {
      const existingIdx = prev.findIndex((p) => p.bookingId === bookingId);
      if (existingIdx !== -1) {
        const updated = [...prev];
        updated[existingIdx] = {
          ...updated[existingIdx],
          amount: booking.totalPrice,
          method,
          provider: resolvedProvider,
          status,
          proofUrl: proofUrl || updated[existingIdx].proofUrl,
          transactionTime: new Date().toISOString(),
          verifiedAt: undefined,
        };
        return updated;
      }
      return [payment, ...prev];
    });

    setBookings((prev) =>
      prev.map((b) =>
        b.id === bookingId
          ? {
              ...b,
              paymentStatus: 'Waiting Verification',
              bookingStatus: 'Pending',
              paymentMethod: method,
              updatedAt: new Date().toISOString(),
            }
          : b
      )
    );

    addAuditLog('PAYMENT_SUBMITTED', `Payment #${paymentId}`, booking.guestName, `Bukti pembayaran ${method} ${formatIDR(booking.totalPrice)} dikirim, menunggu ACC Owner.`);
    addNotification('Pembayaran Masuk - Menunggu ACC Owner', `${booking.guestName} telah mengirim pembayaran ${method} (${formatIDR(booking.totalPrice)}) untuk booking #${bookingId}. Silakan periksa dan ACC untuk menerbitkan tiket invoice.`, 'payment', '/owner/payments');

    const result = await apiMutate('/api/payments', 'POST', {
      bookingId,
      method,
      provider: resolvedProvider,
      proofUrl,
    });
    if (result.ok && result.data?.payment) {
      setPayments((prev) => {
        const idx = prev.findIndex((p) => p.bookingId === bookingId);
        if (idx !== -1) {
          const next = [...prev];
          next[idx] = result.data.payment;
          return next;
        }
        return [result.data.payment, ...prev];
      });
      if (result.data.booking) {
        setBookings((prev) => prev.map((b) => (b.id === bookingId ? result.data.booking : b)));
      }
      void refreshFromServer({ force: true });
      return { success: true, payment: result.data.payment };
    }

    return { success: true, payment };
  };

  const removeGuestOperationalData = (guestId: string, email: string) => {
    const cleanId = guestId && !guestId.startsWith('booking-guest-') ? guestId.trim() : '';
    const cleanEmail = email.trim().toLowerCase();

    const removedBookingIds = new Set(
      bookings
        .filter(
          (b) =>
            (cleanId && b.guestId === cleanId) ||
            (cleanEmail && b.guestEmail.trim().toLowerCase() === cleanEmail)
        )
        .map((b) => b.id)
    );

    setBookings((prev) =>
      prev.filter(
        (b) =>
          !(
            (cleanId && b.guestId === cleanId) ||
            (cleanEmail && b.guestEmail.trim().toLowerCase() === cleanEmail)
          )
      )
    );

    setPayments((prev) =>
      prev.filter(
        (p) => !((cleanId && p.guestId === cleanId) || removedBookingIds.has(p.bookingId))
      )
    );

    const nextReviews = reviews.filter(
      (r) => !((cleanId && r.guestId === cleanId) || (r.bookingId && removedBookingIds.has(r.bookingId)))
    );
    setReviews(nextReviews);

    setProperties((prev) =>
      prev.map((prop) => {
        const propRevs = nextReviews.filter((r) => r.propertyId === prop.id);
        const totalScore = propRevs.reduce((sum, r) => sum + r.rating, 0);
        const avg = propRevs.length > 0 ? parseFloat((totalScore / propRevs.length).toFixed(2)) : 5.0;
        return {
          ...prop,
          rating: avg,
          reviewCount: propRevs.length,
        };
      })
    );

    addAuditLog(
      'OWNER_DELETED_GUEST',
      cleanEmail || cleanId || 'Guest',
      'Owner',
      `Menghapus data tamu ${cleanEmail || cleanId} beserta riwayat pemesanan (${removedBookingIds.size})`
    );
  };

  const verifyPayment = async (paymentId: string, actorName = 'Owner'): Promise<MutationResult> => {
    const payment = payments.find((p) => p.id === paymentId);
    if (!payment) return { success: false, error: 'Pembayaran tidak ditemukan.' };

    setPayments((prev) =>
      prev.map((p) => (p.id === paymentId ? { ...p, status: 'Paid', verifiedAt: new Date().toISOString() } : p))
    );

    setBookings((prev) =>
      prev.map((b) =>
        b.id === payment.bookingId
          ? {
              ...b,
              paymentStatus: 'Paid',
              bookingStatus: b.bookingStatus === 'Pending' ? 'Confirmed' : b.bookingStatus,
              paymentMethod: b.paymentMethod || payment.method,
              updatedAt: new Date().toISOString(),
            }
          : b
      )
    );

    addAuditLog('VERIFY_PAYMENT', `Payment #${paymentId}`, actorName, `Verifikasi dan ACC pembayaran berhasil. Tiket & invoice resmi telah diterbitkan.`);
    addNotification('Pembayaran Disetujui (ACC) & Tiket Terbit!', `Pembayaran untuk booking #${payment.bookingId} telah disetujui oleh Owner. Tiket reservasi dan invoice resmi siap diunduh!`, 'payment', `/invoices/${payment.bookingId}`);
    const result = await apiMutate(`/api/payments/${encodeURIComponent(paymentId)}/verify`, 'POST', { actorName });
    if (result.ok) {
      void refreshFromServer({ force: true });
      return { success: true };
    }
    return { success: false, error: result.error, offline: result.offline };
  };

  const rejectPayment = async (paymentId: string, reason?: string): Promise<MutationResult> => {
    const payment = payments.find((p) => p.id === paymentId);
    if (!payment) return { success: false, error: 'Pembayaran tidak ditemukan.' };

    setPayments((prev) =>
      prev.map((p) => (p.id === paymentId ? { ...p, status: 'Rejected', notes: reason } : p))
    );

    setBookings((prev) =>
      prev.map((b) =>
        b.id === payment.bookingId
          ? {
              ...b,
              paymentStatus: 'Rejected',
              updatedAt: new Date().toISOString(),
            }
          : b
      )
    );

    addAuditLog('REJECT_PAYMENT', `Payment #${paymentId}`, 'Owner', `Menolak pembayaran. Alasan: ${reason || 'Bukti tidak valid'}`);
    const result = await apiMutate(`/api/payments/${encodeURIComponent(paymentId)}/reject`, 'POST', { reason });
    if (result.ok) {
      void refreshFromServer({ force: true });
      return { success: true };
    }
    return { success: false, error: result.error, offline: result.offline };
  };

  // Excel Export Handler using SheetJS (XLSX)
  const exportToExcel = (
    type: 'bookings' | 'revenue' | 'occupancy' | 'guests' | 'payments',
    _dateRange?: { start?: string; end?: string }
  ) => {
    const wb = XLSX.utils.book_new();

    if (type === 'bookings' || type === 'revenue') {
      const data = bookings.map((b) => ({
        'Booking ID': b.id,
        'Nama Tamu': b.guestName,
        'Email': b.guestEmail,
        'No. Telepon': b.guestPhone,
        'Properti': b.propertyName,
        'Unit': b.unitName,
        'Check-In': b.checkIn,
        'Check-Out': b.checkOut,
        'Malam': b.totalNights,
        'Tamu': b.numberOfGuests,
        'Harga / Malam': b.pricePerNight,
        'Subtotal (IDR)': b.subtotal,
        'Diskon (IDR)': b.discount,
        'Biaya Tambahan (IDR)': b.additionalFee,
        'Total Harga (IDR)': b.totalPrice,
        'Metode Bayar': b.paymentMethod || '-',
        'Status Booking': b.bookingStatus,
        'Status Bayar': b.paymentStatus,
        'Tanggal Booking': formatDate(b.createdAt),
      }));
      const ws = XLSX.utils.json_to_sheet(data);
      XLSX.utils.book_append_sheet(wb, ws, 'Laporan_Pemesanan');
      XLSX.writeFile(wb, `Villare_${type.toUpperCase()}_Report_${Date.now()}.xlsx`);
    } else if (type === 'payments') {
      const data = payments.map((p) => ({
        'Payment ID': p.id,
        'Booking ID': p.bookingId,
        'Nama Tamu': p.guestName,
        'Jumlah (IDR)': p.amount,
        'Metode Pembayaran': p.method,
        'Provider / Bank': p.provider || p.bankName || '-',
        'Status': p.status,
        'Waktu Transaksi': p.transactionTime,
        'Waktu Verifikasi': p.verifiedAt || '-',
        'Catatan': p.notes || '-',
      }));
      const ws = XLSX.utils.json_to_sheet(data);
      XLSX.utils.book_append_sheet(wb, ws, 'Laporan_Pembayaran');
      XLSX.writeFile(wb, `Villare_PAYMENTS_Report_${Date.now()}.xlsx`);
    } else if (type === 'guests') {
      // Aggregate guests from bookings
      const guestMap = new Map<string, { name: string; email: string; phone: string; count: number; spent: number; lastBooking: string }>();
      bookings.forEach((b) => {
        const existing = guestMap.get(b.guestEmail) || {
          name: b.guestName,
          email: b.guestEmail,
          phone: b.guestPhone,
          count: 0,
          spent: 0,
          lastBooking: b.checkIn,
        };
        existing.count += 1;
        if (b.paymentStatus === 'Paid') {
          existing.spent += b.totalPrice;
        }
        if (new Date(b.checkIn) > new Date(existing.lastBooking)) {
          existing.lastBooking = b.checkIn;
        }
        guestMap.set(b.guestEmail, existing);
      });

      const data = Array.from(guestMap.values()).map((g) => ({
        'Nama Tamu': g.name,
        'Email Tamu': g.email,
        'No. Telepon': g.phone,
        'Total Pemesanan': g.count,
        'Total Pengeluaran (IDR)': g.spent,
        'Booking Terakhir': g.lastBooking,
      }));
      const ws = XLSX.utils.json_to_sheet(data);
      XLSX.utils.book_append_sheet(wb, ws, 'Laporan_Tamu');
      XLSX.writeFile(wb, `Villare_GUESTS_Report_${Date.now()}.xlsx`);
    } else if (type === 'occupancy') {
      const data = units.map((u) => {
        const unitBookings = bookings.filter((b) => b.unitId === u.id && b.bookingStatus !== 'Cancelled');
        const bookedNights = unitBookings.reduce((sum, b) => sum + b.totalNights, 0);
        const estRevenue = unitBookings.reduce((sum, b) => (b.paymentStatus === 'Paid' ? sum + b.totalPrice : sum), 0);
        return {
          'Unit ID': u.id,
          'Unit Name': u.name,
          'No. Unit': u.unitNumber,
          'Properti': u.propertyName,
          'Lokasi': u.propertyLocation,
          'Kapasitas': u.capacity,
          'Harga / Malam (IDR)': u.price,
          'Status Saat Ini': u.status,
          'Total Malam Dipesan': bookedNights,
          'Estimasi Pendapatan (IDR)': estRevenue,
        };
      });
      const ws = XLSX.utils.json_to_sheet(data);
      XLSX.utils.book_append_sheet(wb, ws, 'Laporan_Okupansi');
      XLSX.writeFile(wb, `Villare_OCCUPANCY_Report_${Date.now()}.xlsx`);
    }
  };

  const markNotificationAsRead = (id: string) => {
    setNotifications((prev) =>
      prev.map((n) => (n.id === id ? { ...n, read: true } : n))
    );
    void apiMutate(`/api/notifications/${encodeURIComponent(id)}/read`, 'PATCH');
  };

  // Review & Rating Operations
  const addReview = (reviewData: {
    propertyId: string;
    propertyName: string;
    unitId?: string;
    unitName?: string;
    guestId: string;
    guestName: string;
    guestAvatar?: string;
    rating: number;
    comment: string;
    bookingId?: string;
  }): { success: boolean; review?: Review; error?: string } => {
    if (!reviewData.comment.trim()) {
      return { success: false, error: 'Silakan tulis ulasan atau pengalaman Anda.' };
    }
    if (!reviewData.rating || reviewData.rating < 1 || reviewData.rating > 5) {
      return { success: false, error: 'Silakan berikan rating bintang 1 hingga 5.' };
    }

    const reviewId = `rev-${Date.now()}`;
    const newReview: Review = {
      id: reviewId,
      propertyId: reviewData.propertyId,
      propertyName: reviewData.propertyName,
      unitId: reviewData.unitId,
      unitName: reviewData.unitName,
      guestId: reviewData.guestId,
      guestName: reviewData.guestName,
      guestAvatar: reviewData.guestAvatar?.trim() ? reviewData.guestAvatar.trim() : undefined,
      rating: reviewData.rating,
      comment: reviewData.comment.trim(),
      bookingId: reviewData.bookingId,
      verifiedStay: true,
      stayDate: new Date().toISOString().split('T')[0],
      createdAt: new Date().toISOString(),
    };

    const nextReviews = [newReview, ...reviews];
    setReviews(nextReviews);

    if (reviewData.bookingId) {
      setBookings((prev) =>
        prev.map((b) =>
          b.id === reviewData.bookingId
            ? { ...b, reviewed: true, updatedAt: new Date().toISOString() }
            : b
        )
      );
    }

    const propertyReviews = nextReviews.filter((r) => r.propertyId === reviewData.propertyId);
    const totalScore = propertyReviews.reduce((sum, r) => sum + r.rating, 0);
    const newAvgRating = parseFloat((totalScore / propertyReviews.length).toFixed(2));
    const newCount = propertyReviews.length;

    setProperties((prev) =>
      prev.map((p) =>
        p.id === reviewData.propertyId
          ? { ...p, rating: newAvgRating, reviewCount: newCount }
          : p
      )
    );

    addAuditLog(
      'ADD_REVIEW',
      `Review #${newReview.id}`,
      reviewData.guestName,
      `Memberikan ulasan ${reviewData.rating}★ untuk ${reviewData.propertyName}`
    );

    addNotification(
      'Ulasan Tamu Baru Diterima',
      `${reviewData.guestName} memberikan ulasan ${reviewData.rating}★ untuk ${reviewData.propertyName}: "${reviewData.comment.slice(0, 60)}..."`,
      'system',
      `/villas/${reviewData.propertyId}`
    );

    void apiMutate('/api/reviews', 'POST', { ...reviewData, id: reviewId }).then((res) => {
      if (res.ok) void refreshFromServer({ force: true });
    });

    return { success: true, review: newReview };
  };

  const getPropertyReviews = (propertyId: string): Review[] => {
    return reviews.filter((r) => r.propertyId === propertyId);
  };

  const getUnitReviews = (unitId: string): Review[] => {
    return reviews.filter((r) => r.unitId === unitId);
  };

  return (
    <VillaContext.Provider
      value={{
        properties,
        units,
        bookings,
        payments,
        auditLogs,
        notifications,
        reviews,
        dbSyncStatus,
        dbSyncError,
        clearDbSyncError,
        refreshCatalog,
        addProperty,
        updateProperty,
        deleteProperty,
        addUnit,
        updateUnit,
        deleteUnit,
        createBooking,
        updateBookingStatus,
        cancelBooking,
        processPayment,
        verifyPayment,
        rejectPayment,
        removeGuestOperationalData,
        checkAvailability,
        getUnitBookedDates,
        exportToExcel,
        markNotificationAsRead,
        addReview,
        getPropertyReviews,
        getUnitReviews,
      }}
    >
      {children}
    </VillaContext.Provider>
  );
};

export const useVilla = () => {
  const context = useContext(VillaContext);
  if (!context) {
    throw new Error('useVilla must be used within a VillaProvider');
  }
  return context;
};
