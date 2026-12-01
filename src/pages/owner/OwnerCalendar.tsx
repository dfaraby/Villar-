import React, { useState, useMemo } from 'react';
import { useVilla } from '../../context/VillaContext';
import { formatDate } from '../../utils/format';
import { ChevronLeft, ChevronRight, Calendar as CalendarIcon, User, Layers } from 'lucide-react';

export const OwnerCalendar: React.FC = () => {
  const { properties, units, bookings } = useVilla();

  const [selectedPropertyId, setSelectedPropertyId] = useState<string>(properties[0]?.id || '');
  const [selectedUnitId, setSelectedUnitId] = useState<string>('all');
  const [currentDate, setCurrentDate] = useState(new Date(2026, 9, 1)); // October 2026

  // Units for selected property
  const propertyUnits = units.filter((u) => u.propertyId === selectedPropertyId);

  // Month navigation
  const prevMonth = () => {
    setCurrentDate(new Date(currentDate.getFullYear(), currentDate.getMonth() - 1, 1));
  };

  const nextMonth = () => {
    setCurrentDate(new Date(currentDate.getFullYear(), currentDate.getMonth() + 1, 1));
  };

  const year = currentDate.getFullYear();
  const month = currentDate.getMonth();

  const monthNames = [
    'Januari', 'Februari', 'Maret', 'April', 'Mei', 'Juni',
    'Juli', 'Agustus', 'September', 'Oktober', 'November', 'Desember',
  ];

  // Days in month
  const daysInMonth = new Date(year, month + 1, 0).getDate();
  const firstDayIndex = new Date(year, month, 1).getDay(); // 0 is Sunday

  // Relevant bookings for this property & unit
  const activeBookings = useMemo(() => {
    return bookings.filter((b) => {
      if (b.propertyId !== selectedPropertyId) return false;
      if (selectedUnitId !== 'all' && b.unitId !== selectedUnitId) return false;
      if (b.bookingStatus === 'Cancelled' || b.bookingStatus === 'Rejected') return false;
      return true;
    });
  }, [bookings, selectedPropertyId, selectedUnitId]);

  return (
    <div className="space-y-6">
      {/* Header & Filters */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="font-serif text-2xl font-semibold text-[#19201E]">
            Kalender Ketersediaan & Okupansi
          </h1>
          <p className="text-xs text-neutral-500 mt-1">
            Lihat jadwal okupansi tanggal terisi, perawatan, dan unit yang siap dipesan.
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

      {/* Legend & Month Navigator */}
      <div className="bg-white p-5 rounded-3xl border border-[#EAE8E2] shadow-sm flex flex-col sm:flex-row items-center justify-between gap-4">
        <div className="flex items-center gap-2">
          <button
            onClick={prevMonth}
            className="p-2 hover:bg-neutral-100 rounded-xl transition-colors text-neutral-700"
          >
            <ChevronLeft className="w-5 h-5" />
          </button>
          <span className="font-serif text-lg font-semibold text-neutral-900 min-w-[160px] text-center">
            {monthNames[month]} {year}
          </span>
          <button
            onClick={nextMonth}
            className="p-2 hover:bg-neutral-100 rounded-xl transition-colors text-neutral-700"
          >
            <ChevronRight className="w-5 h-5" />
          </button>
        </div>

        {/* Legend */}
        <div className="flex flex-wrap items-center gap-4 text-xs">
          <div className="flex items-center gap-1.5">
            <span className="w-3 h-3 rounded-full bg-emerald-500" />
            <span className="text-neutral-600">Available (Kosong)</span>
          </div>
          <div className="flex items-center gap-1.5">
            <span className="w-3 h-3 rounded-full bg-[#B8935A]" />
            <span className="text-neutral-600">Booked (Terkonfirmasi)</span>
          </div>
          <div className="flex items-center gap-1.5">
            <span className="w-3 h-3 rounded-full bg-blue-500" />
            <span className="text-neutral-600">Checked-in (Menginap)</span>
          </div>
          <div className="flex items-center gap-1.5">
            <span className="w-3 h-3 rounded-full bg-amber-400" />
            <span className="text-neutral-600">Pending Payment</span>
          </div>
        </div>
      </div>

      {/* Calendar Grid */}
      <div className="bg-white rounded-3xl border border-[#EAE8E2] shadow-sm overflow-hidden p-6">
        {/* Days of week header */}
        <div className="grid grid-cols-7 gap-2 mb-3 text-center text-xs font-semibold text-neutral-400 uppercase tracking-wider">
          <div>Min</div>
          <div>Sen</div>
          <div>Sel</div>
          <div>Rab</div>
          <div>Kam</div>
          <div>Jum</div>
          <div>Sab</div>
        </div>

        {/* Date cells */}
        <div className="grid grid-cols-7 gap-2">
          {/* Empty prefix cells */}
          {Array.from({ length: firstDayIndex }).map((_, i) => (
            <div key={`empty-${i}`} className="min-h-[100px] p-2 bg-[#FAF9F6]/50 rounded-2xl border border-transparent" />
          ))}

          {/* Days */}
          {Array.from({ length: daysInMonth }).map((_, i) => {
            const dayNum = i + 1;
            const dateStr = `${year}-${String(month + 1).padStart(2, '0')}-${String(dayNum).padStart(2, '0')}`;
            const currentDayTime = new Date(dateStr).getTime();

            // Find bookings that cover this date
            const dayBookings = activeBookings.filter((b) => {
              const start = new Date(b.checkIn).getTime();
              const end = new Date(b.checkOut).getTime();
              return currentDayTime >= start && currentDayTime < end;
            });

            return (
              <div
                key={dayNum}
                className={`min-h-[100px] p-2.5 rounded-2xl border transition-all flex flex-col justify-between ${
                  dayBookings.length > 0
                    ? 'bg-[#FAF8F5] border-[#E8DFC8]'
                    : 'bg-white border-[#EAE8E2] hover:border-neutral-300'
                }`}
              >
                <div className="flex items-center justify-between">
                  <span className="text-xs font-bold text-neutral-800 font-mono">
                    {dayNum}
                  </span>
                  {dayBookings.length === 0 && (
                    <span className="w-2 h-2 rounded-full bg-emerald-400" title="Tersedia" />
                  )}
                </div>

                {/* Badges for bookings on this day */}
                <div className="space-y-1 mt-1">
                  {dayBookings.map((b) => (
                    <div
                      key={b.id}
                      className={`p-1 rounded-lg text-[10px] leading-tight truncate font-medium ${
                        b.bookingStatus === 'CheckedIn'
                          ? 'bg-blue-100 text-blue-900 border border-blue-200'
                          : b.bookingStatus === 'Confirmed'
                          ? 'bg-[#EAE0CD] text-[#544324] border border-[#D9C7A8]'
                          : 'bg-amber-100 text-amber-900 border border-amber-200'
                      }`}
                      title={`${b.guestName} (${b.unitName}) - ${b.bookingStatus}`}
                    >
                      <span className="font-semibold block truncate">{b.guestName}</span>
                      <span className="text-[9px] opacity-80 block truncate">{b.unitName}</span>
                    </div>
                  ))}
                </div>

                <div className="text-[9px] text-neutral-400 mt-auto text-right">
                  {dayBookings.length > 0 ? `${dayBookings.length} Terisi` : 'Tersedia'}
                </div>
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
};
