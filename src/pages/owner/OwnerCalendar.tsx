import React, { useState, useMemo } from 'react';
import { Link } from 'react-router-dom';
import { useAuth } from '../../context/AuthContext';
import { useVilla } from '../../context/VillaContext';
import { Booking } from '../../types';
import { formatDate, formatIDR } from '../../utils/format';
import {
  ChevronLeft,
  ChevronRight,
  Calendar as CalendarIcon,
  CheckCircle2,
  Clock,
  LogIn,
  LogOut,
  Mail,
  Phone,
  Home,
  CreditCard,
  ExternalLink,
  Users,
} from 'lucide-react';

function toDateKey(dateInput: string): string {
  if (!dateInput) return '';
  const trimmed = dateInput.trim();
  if (/^\d{4}-\d{2}-\d{2}/.test(trimmed)) {
    return trimmed.slice(0, 10);
  }
  const d = new Date(trimmed);
  if (Number.isNaN(d.getTime())) return '';
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
}

function getTodayDateKey(): string {
  const now = new Date();
  return `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}-${String(now.getDate()).padStart(2, '0')}`;
}

export const OwnerCalendar: React.FC = () => {
  const { user } = useAuth();
  const { properties, units, bookings, updateBookingStatus } = useVilla();

  const todayKey = useMemo(() => getTodayDateKey(), []);

  const [selectedPropertyId, setSelectedPropertyId] = useState<string>('all');
  const [selectedUnitId, setSelectedUnitId] = useState<string>('all');
  const [currentDate, setCurrentDate] = useState<Date>(() => {
    const now = new Date();
    return new Date(now.getFullYear(), now.getMonth(), 1);
  });
  const [selectedDateStr, setSelectedDateStr] = useState<string>(() => getTodayDateKey());
  const [focusedBookingId, setFocusedBookingId] = useState<string | null>(null);
  const [actionFeedback, setActionFeedback] = useState<string | null>(null);
  const [busyBookingId, setBusyBookingId] = useState<string | null>(null);

  // Units scoped to selected property (or all units)
  const propertyUnits = useMemo(() => {
    if (selectedPropertyId === 'all') return units;
    return units.filter((u) => u.propertyId === selectedPropertyId);
  }, [units, selectedPropertyId]);

  const prevMonth = () => {
    setCurrentDate(new Date(currentDate.getFullYear(), currentDate.getMonth() - 1, 1));
  };

  const nextMonth = () => {
    setCurrentDate(new Date(currentDate.getFullYear(), currentDate.getMonth() + 1, 1));
  };

  const goToToday = () => {
    const now = new Date();
    setCurrentDate(new Date(now.getFullYear(), now.getMonth(), 1));
    setSelectedDateStr(todayKey);
    setFocusedBookingId(null);
  };

  const jumpToBooking = (booking: Booking) => {
    const checkInKey = toDateKey(booking.checkIn);
    if (!checkInKey) return;
    const [y, m] = checkInKey.split('-').map(Number);
    if (y && m) {
      setCurrentDate(new Date(y, m - 1, 1));
      setSelectedDateStr(checkInKey);
      setFocusedBookingId(booking.id);
    }
  };

  const year = currentDate.getFullYear();
  const month = currentDate.getMonth();

  const monthNames = [
    'Januari', 'Februari', 'Maret', 'April', 'Mei', 'Juni',
    'Juli', 'Agustus', 'September', 'Oktober', 'November', 'Desember',
  ];

  const daysInMonth = new Date(year, month + 1, 0).getDate();
  const firstDayIndex = new Date(year, month, 1).getDay();

  // All non-cancelled/non-rejected bookings matching property & unit filter
  const activeBookings = useMemo(() => {
    return bookings.filter((b) => {
      if (selectedPropertyId !== 'all' && b.propertyId !== selectedPropertyId) return false;
      if (selectedUnitId !== 'all' && b.unitId !== selectedUnitId) return false;
      if (b.bookingStatus === 'Cancelled' || b.bookingStatus === 'Rejected') return false;
      return true;
    });
  }, [bookings, selectedPropertyId, selectedUnitId]);

  // Bookings sorted by check-in for quick jump strip
  const upcomingAndActiveBookings = useMemo(() => {
    return [...activeBookings]
      .filter((b) => b.bookingStatus !== 'CheckedOut')
      .sort((a, b) => toDateKey(a.checkIn).localeCompare(toDateKey(b.checkIn)));
  }, [activeBookings]);

  // Bookings covering selectedDateStr (staying nights) + check-outs on that date
  const selectedDayStayBookings = useMemo(() => {
    if (!selectedDateStr) return [];
    return activeBookings.filter((b) => {
      const startKey = toDateKey(b.checkIn);
      const endKey = toDateKey(b.checkOut);
      return startKey && endKey && selectedDateStr >= startKey && selectedDateStr < endKey;
    });
  }, [activeBookings, selectedDateStr]);

  const selectedDayCheckoutBookings = useMemo(() => {
    if (!selectedDateStr) return [];
    return activeBookings.filter((b) => toDateKey(b.checkOut) === selectedDateStr);
  }, [activeBookings, selectedDateStr]);

  const occupiedUnitIdsOnSelectedDate = useMemo(() => {
    return new Set(selectedDayStayBookings.map((b) => b.unitId));
  }, [selectedDayStayBookings]);

  const visibleUnits = useMemo(() => {
    if (selectedUnitId === 'all') return propertyUnits;
    return propertyUnits.filter((u) => u.id === selectedUnitId);
  }, [propertyUnits, selectedUnitId]);

  const handleQuickStatusUpdate = async (
    booking: Booking,
    nextStatus: 'Confirmed' | 'CheckedIn' | 'CheckedOut'
  ) => {
    setBusyBookingId(booking.id);
    await updateBookingStatus(booking.id, nextStatus, user?.name || 'Owner');
    setBusyBookingId(null);
    const labelMap = {
      Confirmed: 'dikonfirmasi',
      CheckedIn: 'di-check-in',
      CheckedOut: 'di-check-out',
    };
    setActionFeedback(`Reservasi #${booking.id} (${booking.guestName}) berhasil ${labelMap[nextStatus]}.`);
    setTimeout(() => setActionFeedback(null), 4000);
  };

  return (
    <div className="space-y-6">
      {/* Header & Filters */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="font-serif text-2xl font-semibold text-[#19201E]">
            Kalender Ketersediaan & Okupansi
          </h1>
          <p className="text-xs text-neutral-500 mt-1">
            Klik tanggal atau reservasi tamu untuk melihat detail jadwal dan mengelola status menginap.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {/* Property Selector */}
          <select
            value={selectedPropertyId}
            onChange={(e) => {
              setSelectedPropertyId(e.target.value);
              setSelectedUnitId('all');
            }}
            className="px-3 py-2 text-xs bg-white border border-[#EAE8E2] rounded-xl focus:outline-none focus:border-[#B8935A] shadow-sm cursor-pointer"
          >
            <option value="all">Semua Properti Villa ({properties.length})</option>
            {properties.map((p) => (
              <option key={p.id} value={p.id}>
                {p.name}
              </option>
            ))}
          </select>

          {/* Unit Selector */}
          <select
            value={selectedUnitId}
            onChange={(e) => setSelectedUnitId(e.target.value)}
            className="px-3 py-2 text-xs bg-white border border-[#EAE8E2] rounded-xl focus:outline-none focus:border-[#B8935A] shadow-sm cursor-pointer"
          >
            <option value="all">Semua Unit ({propertyUnits.length})</option>
            {propertyUnits.map((u) => (
              <option key={u.id} value={u.id}>
                Unit {u.unitNumber} - {u.name}
              </option>
            ))}
          </select>
        </div>
      </div>

      {actionFeedback && (
        <div className="p-3.5 bg-emerald-50 border border-emerald-200 text-emerald-800 rounded-2xl text-xs font-medium flex items-center gap-2">
          <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
          <span>{actionFeedback}</span>
        </div>
      )}

      {/* Quick Jump Bar for Active & Incoming Guest Reservations */}
      <div className="bg-white p-4 rounded-2xl border border-[#EAE8E2] shadow-sm space-y-2.5">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2">
            <CalendarIcon className="w-4 h-4 text-[#B8935A]" />
            <span className="text-xs font-semibold text-[#19201E]">
              Reservasi Tamu Aktif & Mendatang ({upcomingAndActiveBookings.length})
            </span>
          </div>
          <span className="text-[11px] text-neutral-400">
            Klik jadwal untuk lompat ke bulan reservasi
          </span>
        </div>

        {upcomingAndActiveBookings.length === 0 ? (
          <p className="text-xs text-neutral-400 py-1">
            Belum ada reservasi aktif untuk filter villa/unit yang dipilih.
          </p>
        ) : (
          <div className="flex flex-wrap gap-2">
            {upcomingAndActiveBookings.slice(0, 8).map((b) => {
              const isFocused = focusedBookingId === b.id;
              return (
                <button
                  key={b.id}
                  type="button"
                  onClick={() => jumpToBooking(b)}
                  className={`px-3 py-1.5 rounded-xl border text-left transition-all text-[11px] flex items-center gap-2 ${
                    isFocused
                      ? 'bg-[#19201E] text-white border-[#19201E]'
                      : 'bg-[#FAF8F5] hover:bg-[#F1ECE2] text-[#19201E] border-[#E8DFC8]'
                  }`}
                >
                  <span
                    className={`w-2 h-2 rounded-full shrink-0 ${
                      b.bookingStatus === 'CheckedIn'
                        ? 'bg-blue-500'
                        : b.bookingStatus === 'Confirmed'
                        ? 'bg-[#B8935A]'
                        : 'bg-amber-400'
                    }`}
                  />
                  <span className="font-semibold">{b.guestName}</span>
                  <span className={isFocused ? 'text-neutral-300' : 'text-neutral-500'}>
                    · {b.unitName} ({formatDate(b.checkIn)})
                  </span>
                </button>
              );
            })}
          </div>
        )}
      </div>

      {/* Legend & Month Navigator */}
      <div className="bg-white p-5 rounded-3xl border border-[#EAE8E2] shadow-sm flex flex-col sm:flex-row items-center justify-between gap-4">
        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={prevMonth}
            className="p-2 hover:bg-neutral-100 rounded-xl transition-colors text-neutral-700"
            aria-label="Bulan sebelumnya"
          >
            <ChevronLeft className="w-5 h-5" />
          </button>
          <span className="font-serif text-lg font-semibold text-neutral-900 min-w-[160px] text-center">
            {monthNames[month]} {year}
          </span>
          <button
            type="button"
            onClick={nextMonth}
            className="p-2 hover:bg-neutral-100 rounded-xl transition-colors text-neutral-700"
            aria-label="Bulan berikutnya"
          >
            <ChevronRight className="w-5 h-5" />
          </button>
          <button
            type="button"
            onClick={goToToday}
            className="ml-1 px-3 py-1.5 text-xs font-medium bg-[#FAF8F5] hover:bg-[#EAE0CD] border border-[#EAE8E2] text-[#19201E] rounded-xl transition-colors"
          >
            Bulan Ini
          </button>
        </div>

        {/* Legend */}
        <div className="flex flex-wrap items-center gap-4 text-xs">
          <div className="flex items-center gap-1.5">
            <span className="w-3 h-3 rounded-full bg-emerald-500" />
            <span className="text-neutral-600">Available</span>
          </div>
          <div className="flex items-center gap-1.5">
            <span className="w-3 h-3 rounded-full bg-[#B8935A]" />
            <span className="text-neutral-600">Confirmed</span>
          </div>
          <div className="flex items-center gap-1.5">
            <span className="w-3 h-3 rounded-full bg-blue-500" />
            <span className="text-neutral-600">Checked-In</span>
          </div>
          <div className="flex items-center gap-1.5">
            <span className="w-3 h-3 rounded-full bg-amber-400" />
            <span className="text-neutral-600">Pending / Menunggu Bayar</span>
          </div>
        </div>
      </div>

      {/* Calendar Grid */}
      <div className="bg-white rounded-3xl border border-[#EAE8E2] shadow-sm overflow-hidden p-4 sm:p-6">
        <div className="grid grid-cols-7 gap-2 mb-3 text-center text-xs font-semibold text-neutral-400 uppercase tracking-wider">
          <div>Min</div>
          <div>Sen</div>
          <div>Sel</div>
          <div>Rab</div>
          <div>Kam</div>
          <div>Jum</div>
          <div>Sab</div>
        </div>

        <div className="grid grid-cols-7 gap-2">
          {Array.from({ length: firstDayIndex }).map((_, i) => (
            <div
              key={`empty-${i}`}
              className="min-h-[100px] p-2 bg-[#FAF9F6]/50 rounded-2xl border border-transparent"
            />
          ))}

          {Array.from({ length: daysInMonth }).map((_, i) => {
            const dayNum = i + 1;
            const dateStr = `${year}-${String(month + 1).padStart(2, '0')}-${String(dayNum).padStart(2, '0')}`;
            const isToday = dateStr === todayKey;
            const isSelected = dateStr === selectedDateStr;

            const dayBookings = activeBookings.filter((b) => {
              const startKey = toDateKey(b.checkIn);
              const endKey = toDateKey(b.checkOut);
              return startKey && endKey && dateStr >= startKey && dateStr < endKey;
            });

            const dayCheckouts = activeBookings.filter((b) => toDateKey(b.checkOut) === dateStr);

            return (
              <button
                key={dayNum}
                type="button"
                onClick={() => {
                  setSelectedDateStr(dateStr);
                  setFocusedBookingId(dayBookings[0]?.id || null);
                }}
                className={`min-h-[105px] p-2.5 rounded-2xl border transition-all flex flex-col justify-between text-left cursor-pointer ${
                  isSelected
                    ? 'ring-2 ring-[#19201E] border-[#19201E] bg-[#FAF8F5]'
                    : dayBookings.length > 0
                    ? 'bg-[#FAF8F5] border-[#E8DFC8] hover:border-[#B8935A]'
                    : 'bg-white border-[#EAE8E2] hover:border-[#B8935A]'
                }`}
              >
                <div className="flex items-center justify-between w-full">
                  <span
                    className={`text-xs font-bold font-mono px-1.5 py-0.5 rounded-md ${
                      isToday
                        ? 'bg-[#19201E] text-white'
                        : 'text-neutral-800'
                    }`}
                  >
                    {dayNum}
                  </span>
                  {dayBookings.length === 0 ? (
                    <span className="w-2 h-2 rounded-full bg-emerald-400" title="Tersedia" />
                  ) : (
                    <span className="text-[9px] font-semibold text-[#8C734B]">
                      {dayBookings.length} Tamu
                    </span>
                  )}
                </div>

                {/* Badges for bookings on this day */}
                <div className="space-y-1 mt-1 w-full">
                  {dayBookings.slice(0, 2).map((b) => (
                    <div
                      key={b.id}
                      onClick={(e) => {
                        e.stopPropagation();
                        setSelectedDateStr(dateStr);
                        setFocusedBookingId(b.id);
                      }}
                      className={`p-1 rounded-lg text-[10px] leading-tight truncate font-medium ${
                        b.bookingStatus === 'CheckedIn'
                          ? 'bg-blue-100 text-blue-900 border border-blue-200'
                          : b.bookingStatus === 'Confirmed'
                          ? 'bg-[#EAE0CD] text-[#544324] border border-[#D9C7A8]'
                          : b.bookingStatus === 'CheckedOut'
                          ? 'bg-neutral-100 text-neutral-600 border border-neutral-200'
                          : 'bg-amber-100 text-amber-900 border border-amber-200'
                      }`}
                      title={`${b.guestName} (${b.unitName}) - ${b.bookingStatus}`}
                    >
                      <span className="font-semibold block truncate">{b.guestName}</span>
                      <span className="text-[9px] opacity-80 block truncate">{b.unitName}</span>
                    </div>
                  ))}
                  {dayBookings.length > 2 && (
                    <span className="block text-[9px] font-semibold text-[#8C734B] px-1">
                      +{dayBookings.length - 2} reservasi lainnya
                    </span>
                  )}
                  {dayCheckouts.length > 0 && (
                    <span className="block text-[9px] text-neutral-500 px-1 truncate">
                      Check-out: {dayCheckouts[0].guestName}
                    </span>
                  )}
                </div>

                <div className="text-[9px] text-neutral-400 mt-auto text-right w-full">
                  {dayBookings.length > 0 ? `${dayBookings.length} Terisi` : 'Tersedia'}
                </div>
              </button>
            );
          })}
        </div>
      </div>

      {/* Selected Date Interactive Detail Panel */}
      <div className="bg-white rounded-3xl border border-[#EAE8E2] shadow-sm p-6 space-y-5">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-4 border-b border-neutral-100">
          <div>
            <p className="text-[11px] uppercase tracking-wider font-semibold text-[#B8935A]">
              Detail Jadwal Tanggal Terpilih
            </p>
            <h2 className="font-serif text-xl font-semibold text-[#19201E] mt-0.5">
              {selectedDateStr ? formatDate(selectedDateStr) : '-'}
            </h2>
          </div>

          <div className="flex flex-wrap items-center gap-2 text-xs">
            <span className="px-3 py-1 rounded-full bg-[#FAF8F5] border border-[#EBE3D5] font-medium text-[#19201E]">
              {selectedDayStayBookings.length} Reservasi Menginap
            </span>
            <span className="px-3 py-1 rounded-full bg-emerald-50 border border-emerald-200 font-medium text-emerald-700">
              {Math.max(0, visibleUnits.length - occupiedUnitIdsOnSelectedDate.size)} Unit Tersedia
            </span>
          </div>
        </div>

        {/* Bookings on Selected Date */}
        {selectedDayStayBookings.length === 0 ? (
          <div className="p-6 bg-[#FAF9F6] rounded-2xl border border-dashed border-[#EAE8E2] text-center space-y-2">
            <p className="text-sm font-medium text-neutral-700">
              Tidak ada tamu yang menginap pada tanggal {formatDate(selectedDateStr)}.
            </p>
            <p className="text-xs text-neutral-500">
              Semua {visibleUnits.length} unit dalam filter saat ini tersedia untuk reservasi baru.
            </p>
          </div>
        ) : (
          <div className="space-y-3">
            {selectedDayStayBookings.map((b) => {
              const isFocused = focusedBookingId === b.id;
              const isBusy = busyBookingId === b.id;
              return (
                <div
                  key={b.id}
                  className={`p-4 sm:p-5 rounded-2xl border transition-all space-y-4 ${
                    isFocused
                      ? 'bg-[#FAF8F5] border-[#B8935A] shadow-sm'
                      : 'bg-[#FAF9F6] border-[#EAE8E2]'
                  }`}
                >
                  <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
                    <div className="space-y-1.5">
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="font-mono text-xs font-bold text-neutral-900">
                          {b.id}
                        </span>
                        <span
                          className={`px-2.5 py-0.5 rounded-full text-[10px] font-semibold ${
                            b.bookingStatus === 'CheckedIn'
                              ? 'bg-blue-100 text-blue-800'
                              : b.bookingStatus === 'Confirmed'
                              ? 'bg-[#EAE0CD] text-[#544324]'
                              : b.bookingStatus === 'CheckedOut'
                              ? 'bg-neutral-200 text-neutral-700'
                              : 'bg-amber-100 text-amber-800'
                          }`}
                        >
                          {b.bookingStatus}
                        </span>
                        <span
                          className={`px-2.5 py-0.5 rounded-full text-[10px] font-semibold ${
                            b.paymentStatus === 'Paid'
                              ? 'bg-emerald-50 text-emerald-700 border border-emerald-200'
                              : b.paymentStatus === 'Waiting Verification'
                              ? 'bg-purple-50 text-purple-700 border border-purple-200'
                              : 'bg-amber-50 text-amber-700 border border-amber-200'
                          }`}
                        >
                          Bayar: {b.paymentStatus}
                        </span>
                      </div>

                      <p className="text-sm font-semibold text-[#19201E]">
                        {b.guestName} ·{' '}
                        <span className="text-[#8C734B] font-medium">
                          {b.propertyName} — {b.unitName}
                        </span>
                      </p>

                      <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-neutral-600">
                        <span className="inline-flex items-center gap-1">
                          <Clock className="w-3.5 h-3.5 text-[#B8935A]" />
                          {formatDate(b.checkIn)} s/d {formatDate(b.checkOut)} ({b.totalNights} Malam)
                        </span>
                        <span className="inline-flex items-center gap-1">
                          <Users className="w-3.5 h-3.5 text-neutral-400" />
                          {b.numberOfGuests} Tamu
                        </span>
                        {b.guestEmail && (
                          <span className="inline-flex items-center gap-1">
                            <Mail className="w-3.5 h-3.5 text-neutral-400" />
                            {b.guestEmail}
                          </span>
                        )}
                        {b.guestPhone && (
                          <span className="inline-flex items-center gap-1">
                            <Phone className="w-3.5 h-3.5 text-neutral-400" />
                            {b.guestPhone}
                          </span>
                        )}
                      </div>
                    </div>

                    <div className="flex flex-col sm:items-end gap-2 shrink-0">
                      <p className="font-mono text-sm font-bold text-[#19201E] tabular-nums">
                        {formatIDR(b.totalPrice)}
                      </p>

                      <div className="flex flex-wrap items-center gap-2">
                        {b.bookingStatus === 'Pending' && (
                          <button
                            type="button"
                            disabled={isBusy}
                            onClick={() => handleQuickStatusUpdate(b, 'Confirmed')}
                            className="px-3 py-1.5 bg-emerald-600 hover:bg-emerald-700 text-white rounded-xl text-xs font-semibold flex items-center gap-1 transition-colors disabled:opacity-50"
                          >
                            <CheckCircle2 className="w-3.5 h-3.5" />
                            <span>Konfirmasi</span>
                          </button>
                        )}

                        {b.bookingStatus === 'Confirmed' && (
                          <button
                            type="button"
                            disabled={isBusy}
                            onClick={() => handleQuickStatusUpdate(b, 'CheckedIn')}
                            className="px-3 py-1.5 bg-blue-600 hover:bg-blue-700 text-white rounded-xl text-xs font-semibold flex items-center gap-1 transition-colors disabled:opacity-50"
                          >
                            <LogIn className="w-3.5 h-3.5" />
                            <span>Check-In</span>
                          </button>
                        )}

                        {b.bookingStatus === 'CheckedIn' && (
                          <button
                            type="button"
                            disabled={isBusy}
                            onClick={() => handleQuickStatusUpdate(b, 'CheckedOut')}
                            className="px-3 py-1.5 bg-[#19201E] hover:bg-[#B8935A] text-white rounded-xl text-xs font-semibold flex items-center gap-1 transition-colors disabled:opacity-50"
                          >
                            <LogOut className="w-3.5 h-3.5" />
                            <span>Check-Out</span>
                          </button>
                        )}

                        {b.paymentStatus !== 'Paid' && (
                          <Link
                            to="/owner/payments"
                            className="px-3 py-1.5 bg-white hover:bg-neutral-100 border border-[#DDD7CC] text-[#19201E] rounded-xl text-xs font-medium inline-flex items-center gap-1 transition-colors"
                          >
                            <CreditCard className="w-3.5 h-3.5 text-[#B8935A]" />
                            <span>Cek Pembayaran</span>
                          </Link>
                        )}

                        <Link
                          to="/owner/bookings"
                          className="px-3 py-1.5 bg-white hover:bg-neutral-100 border border-[#DDD7CC] text-neutral-700 rounded-xl text-xs font-medium inline-flex items-center gap-1 transition-colors"
                        >
                          <span>Kelola</span>
                          <ExternalLink className="w-3 h-3" />
                        </Link>
                      </div>
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        )}

        {/* Scheduled Check-outs on Selected Date */}
        {selectedDayCheckoutBookings.length > 0 && (
          <div className="pt-2 space-y-2">
            <h3 className="text-xs font-bold uppercase tracking-wider text-neutral-500">
              Jadwal Check-Out pada {formatDate(selectedDateStr)}
            </h3>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
              {selectedDayCheckoutBookings.map((b) => (
                <div
                  key={`co-${b.id}`}
                  className="p-3 bg-[#FAF9F6] rounded-xl border border-[#EAE8E2] flex items-center justify-between text-xs"
                >
                  <div>
                    <p className="font-semibold text-neutral-900">{b.guestName}</p>
                    <p className="text-[11px] text-neutral-500">
                      {b.unitName} · ID: {b.id}
                    </p>
                  </div>
                  <span className="px-2 py-0.5 rounded-full bg-neutral-200 text-neutral-700 text-[10px] font-semibold">
                    Check-Out
                  </span>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* Unit Availability Breakdown for Selected Date */}
        {visibleUnits.length > 0 && (
          <div className="pt-3 border-t border-neutral-100 space-y-2.5">
            <div className="flex items-center gap-2">
              <Home className="w-4 h-4 text-[#B8935A]" />
              <h3 className="text-xs font-bold uppercase tracking-wider text-neutral-600">
                Status Unit pada {formatDate(selectedDateStr)}
              </h3>
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2.5">
              {visibleUnits.map((u) => {
                const isBooked = occupiedUnitIdsOnSelectedDate.has(u.id);
                return (
                  <div
                    key={u.id}
                    className={`p-3 rounded-xl border text-xs flex items-center justify-between gap-2 ${
                      isBooked
                        ? 'bg-[#FAF8F5] border-[#E8DFC8]'
                        : u.status === 'Maintenance'
                        ? 'bg-amber-50/50 border-amber-200'
                        : 'bg-white border-[#EAE8E2]'
                    }`}
                  >
                    <div className="min-w-0">
                      <p className="font-semibold text-[#19201E] truncate">
                        Unit {u.unitNumber} · {u.name}
                      </p>
                      <p className="text-[10px] text-neutral-500 truncate">{u.propertyName}</p>
                    </div>
                    <span
                      className={`px-2 py-0.5 rounded-full text-[10px] font-semibold shrink-0 ${
                        isBooked
                          ? 'bg-[#EAE0CD] text-[#544324]'
                          : u.status === 'Maintenance'
                          ? 'bg-amber-100 text-amber-800'
                          : 'bg-emerald-50 text-emerald-700'
                      }`}
                    >
                      {isBooked ? 'Terisi' : u.status === 'Maintenance' ? 'Perawatan' : 'Tersedia'}
                    </span>
                  </div>
                );
              })}
            </div>
          </div>
        )}
      </div>
    </div>
  );
};
