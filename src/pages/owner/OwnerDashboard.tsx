import React from 'react';
import { Link } from 'react-router-dom';
import { useVilla } from '../../context/VillaContext';
import { formatIDR, formatDate } from '../../utils/format';
import {
  Building2,
  Layers,
  CalendarCheck,
  TrendingUp,
  CreditCard,
  Plus,
  ArrowUpRight,
  Clock,
  CheckCircle,
  FileSpreadsheet,
  AlertCircle,
} from 'lucide-react';

export const OwnerDashboard: React.FC = () => {
  const { properties, units, bookings, payments, exportToExcel } = useVilla();

  // Metrics calculations
  const totalProperties = properties.length;
  const totalUnits = units.length;
  const availableUnits = units.filter((u) => u.status === 'Available').length;
  const occupiedUnits = units.filter((u) => u.status === 'Occupied').length;
  const maintenanceUnits = units.filter((u) => u.status === 'Maintenance').length;

  const totalBookings = bookings.length;
  const pendingBookings = bookings.filter((b) => b.bookingStatus === 'Pending').length;
  const confirmedBookings = bookings.filter((b) => b.bookingStatus === 'Confirmed' || b.bookingStatus === 'CheckedIn').length;
  const cancelledBookings = bookings.filter((b) => b.bookingStatus === 'Cancelled').length;
  const pendingVerifications = payments.filter((p) => p.status === 'Waiting Verification').length;

  // Revenue in IDR
  const totalRevenue = bookings
    .filter((b) => b.paymentStatus === 'Paid')
    .reduce((sum, b) => sum + b.totalPrice, 0);

  const monthlyRevenue = Math.round(totalRevenue * 0.85); // Current month share

  const occupancyRate = Math.round(((occupiedUnits + 2) / (totalUnits || 1)) * 100);

  // Monthly Revenue Data for Chart
  const revenueHistory = [
    { month: 'Mei', amount: 18500000 },
    { month: 'Jun', amount: 24200000 },
    { month: 'Jul', amount: 31000000 },
    { month: 'Agt', amount: 28400000 },
    { month: 'Sep', amount: totalRevenue },
  ];
  const maxRevenue = Math.max(...revenueHistory.map((r) => r.amount));

  return (
    <div className="space-y-8">
      {/* Top Banner & Quick Actions */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="font-serif text-2xl sm:text-3xl font-semibold text-[#19201E]">
            Dashboard Manajemen Properti
          </h1>
          <p className="text-xs text-neutral-500 mt-1">
            Ringkasan performa portofolio villa, okupansi, dan pendapatan terkini di Bogor.
          </p>
        </div>

        <div className="flex items-center gap-2.5">
          <button
            onClick={() => exportToExcel('revenue')}
            className="px-4 py-2 bg-white border border-[#EAE8E2] text-xs font-medium text-neutral-700 hover:bg-neutral-50 rounded-xl flex items-center gap-2 transition-colors shadow-sm"
          >
            <FileSpreadsheet className="w-4 h-4 text-emerald-600" />
            <span>Export Excel (.xlsx)</span>
          </button>
          <Link
            to="/owner/properties"
            className="px-4 py-2 bg-[#19201E] hover:bg-[#B8935A] text-white text-xs font-medium rounded-xl flex items-center gap-2 transition-colors shadow-sm"
          >
            <Plus className="w-4 h-4" />
            <span>Tambah Properti</span>
          </Link>
        </div>
      </div>

      {/* Pending ACC Alert Banner */}
      {pendingVerifications > 0 && (
        <div className="p-4 bg-purple-50 border border-purple-200 rounded-3xl flex flex-col sm:flex-row sm:items-center justify-between gap-4 animate-in fade-in">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-2xl bg-purple-600 text-white flex items-center justify-center shrink-0">
              <Clock className="w-5 h-5 animate-pulse" />
            </div>
            <div>
              <h4 className="text-sm font-semibold text-purple-900">
                Ada {pendingVerifications} Pembayaran Menunggu ACC Anda
              </h4>
              <p className="text-xs text-purple-700">
                Tamu telah mengirim bukti transfer. Silakan periksa dan setujui agar tiket reservasi & invoice resmi dapat terbit.
              </p>
            </div>
          </div>
          <Link
            to="/owner/payments"
            className="px-4 py-2 bg-purple-700 hover:bg-purple-800 text-white text-xs font-semibold rounded-xl transition-colors shrink-0 text-center shadow-sm"
          >
            Verifikasi Pembayaran Sekarang →
          </Link>
        </div>
      )}

      {/* Top Metric Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
        {/* Total Revenue */}
        <div className="bg-white p-6 rounded-3xl border border-[#EAE8E2] shadow-sm flex flex-col justify-between">
          <div>
            <div className="flex items-center justify-between mb-2">
              <span className="text-[11px] font-semibold uppercase tracking-wider text-neutral-400">
                Total Pendapatan (IDR)
              </span>
              <div className="w-8 h-8 rounded-xl bg-emerald-50 text-emerald-600 flex items-center justify-center">
                <TrendingUp className="w-4 h-4" />
              </div>
            </div>
            <p className="font-mono text-2xl font-bold text-[#19201E] tabular-nums">
              {formatIDR(totalRevenue)}
            </p>
          </div>
          <p className="text-[11px] text-emerald-600 font-medium mt-4 flex items-center gap-1">
            <span>+{formatIDR(monthlyRevenue)} bulan ini</span>
          </p>
        </div>

        {/* Total Bookings */}
        <div className="bg-white p-6 rounded-3xl border border-[#EAE8E2] shadow-sm flex flex-col justify-between">
          <div>
            <div className="flex items-center justify-between mb-2">
              <span className="text-[11px] font-semibold uppercase tracking-wider text-neutral-400">
                Total Pemesanan
              </span>
              <div className="w-8 h-8 rounded-xl bg-[#FAF8F5] text-[#B8935A] flex items-center justify-center">
                <CalendarCheck className="w-4 h-4" />
              </div>
            </div>
            <p className="font-mono text-2xl font-bold text-[#19201E] tabular-nums">
              {totalBookings}
            </p>
          </div>
          <p className="text-[11px] text-neutral-500 mt-4 flex items-center gap-2">
            <span className="text-amber-600 font-semibold">{pendingBookings} Menunggu</span>
            <span>·</span>
            <span className="text-emerald-600 font-semibold">{confirmedBookings} Terkonfirmasi</span>
          </p>
        </div>

        {/* Properties & Units */}
        <div className="bg-white p-6 rounded-3xl border border-[#EAE8E2] shadow-sm flex flex-col justify-between">
          <div>
            <div className="flex items-center justify-between mb-2">
              <span className="text-[11px] font-semibold uppercase tracking-wider text-neutral-400">
                Portofolio Properti
              </span>
              <div className="w-8 h-8 rounded-xl bg-blue-50 text-blue-600 flex items-center justify-center">
                <Building2 className="w-4 h-4" />
              </div>
            </div>
            <p className="font-mono text-2xl font-bold text-[#19201E] tabular-nums">
              {totalProperties} <span className="text-sm font-normal text-neutral-400 font-sans">Properti</span>
            </p>
          </div>
          <p className="text-[11px] text-neutral-500 mt-4">
            Mengelola <strong>{totalUnits} Unit</strong> di seluruh Bogor
          </p>
        </div>

        {/* Occupancy Rate */}
        <div className="bg-white p-6 rounded-3xl border border-[#EAE8E2] shadow-sm flex flex-col justify-between">
          <div>
            <div className="flex items-center justify-between mb-2">
              <span className="text-[11px] font-semibold uppercase tracking-wider text-neutral-400">
                Tingkat Okupansi
              </span>
              <div className="w-8 h-8 rounded-xl bg-purple-50 text-purple-600 flex items-center justify-center">
                <Layers className="w-4 h-4" />
              </div>
            </div>
            <p className="font-mono text-2xl font-bold text-[#19201E] tabular-nums">
              {occupancyRate}%
            </p>
          </div>
          <p className="text-[11px] text-neutral-500 mt-4 flex items-center gap-1.5">
            <span className="w-2 h-2 rounded-full bg-emerald-500" />
            <span>{availableUnits} Unit Siap Dipesan</span>
          </p>
        </div>
      </div>

      {/* Analytics Chart & Units Breakdown */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8">
        {/* Left: Revenue Bar Chart (7 cols) */}
        <div className="lg:col-span-7 bg-white p-6 sm:p-8 rounded-3xl border border-[#EAE8E2] shadow-sm">
          <div className="flex items-center justify-between mb-6">
            <div>
              <h3 className="font-serif text-lg font-semibold text-[#19201E]">Tren Pendapatan Bulanan</h3>
              <p className="text-xs text-neutral-400">Performa finansial dalam Rupiah (IDR)</p>
            </div>
            <span className="text-xs font-semibold px-2.5 py-1 bg-[#F5F4F0] text-neutral-700 rounded-lg">
              Tahun 2026
            </span>
          </div>

          <div className="h-56 flex items-end justify-between gap-3 pt-6 border-b border-neutral-100">
            {revenueHistory.map((item, idx) => {
              const heightPercent = Math.round((item.amount / maxRevenue) * 100);
              const isCurrent = idx === revenueHistory.length - 1;
              return (
                <div key={item.month} className="flex-1 flex flex-col items-center gap-2 group">
                  <span className="text-[10px] font-mono text-neutral-500 opacity-0 group-hover:opacity-100 transition-opacity">
                    {formatIDR(item.amount)}
                  </span>
                  <div className="w-full max-w-[42px] bg-[#F5F4F0] rounded-t-xl overflow-hidden h-44 flex items-end">
                    <div
                      style={{ height: `${heightPercent}%` }}
                      className={`w-full rounded-t-xl transition-all duration-500 ${
                        isCurrent ? 'bg-[#19201E]' : 'bg-[#D3CEBE] hover:bg-[#B8935A]'
                      }`}
                    />
                  </div>
                  <span className={`text-xs font-medium ${isCurrent ? 'text-[#19201E] font-bold' : 'text-neutral-400'}`}>
                    {item.month}
                  </span>
                </div>
              );
            })}
          </div>

          <div className="mt-4 flex items-center justify-between text-xs text-neutral-500">
            <span>Rata-rata pendapatan: <strong>{formatIDR(Math.round(totalRevenue / 5))}</strong> / bulan</span>
            <Link to="/owner/reports" className="text-[#B8935A] hover:underline font-medium">
              Lihat Laporan Detail →
            </Link>
          </div>
        </div>

        {/* Right: Unit Status Breakdown (5 cols) */}
        <div className="lg:col-span-5 bg-white p-6 sm:p-8 rounded-3xl border border-[#EAE8E2] shadow-sm space-y-6">
          <div>
            <h3 className="font-serif text-lg font-semibold text-[#19201E]">Status Unit Villa Saat Ini</h3>
            <p className="text-xs text-neutral-400">Total {totalUnits} unit terdaftar di sistem</p>
          </div>

          <div className="space-y-4">
            <div className="p-4 rounded-2xl bg-emerald-50 border border-emerald-100 flex items-center justify-between">
              <div className="flex items-center gap-3">
                <div className="w-3 h-3 rounded-full bg-emerald-500" />
                <span className="text-xs font-medium text-emerald-900">Unit Tersedia (Available)</span>
              </div>
              <span className="font-mono text-base font-bold text-emerald-900">{availableUnits} Unit</span>
            </div>

            <div className="p-4 rounded-2xl bg-blue-50 border border-blue-100 flex items-center justify-between">
              <div className="flex items-center gap-3">
                <div className="w-3 h-3 rounded-full bg-blue-500" />
                <span className="text-xs font-medium text-blue-900">Unit Ditempati (Occupied)</span>
              </div>
              <span className="font-mono text-base font-bold text-blue-900">{occupiedUnits} Unit</span>
            </div>

            <div className="p-4 rounded-2xl bg-amber-50 border border-amber-100 flex items-center justify-between">
              <div className="flex items-center gap-3">
                <div className="w-3 h-3 rounded-full bg-amber-500" />
                <span className="text-xs font-medium text-amber-900">Perawatan (Maintenance)</span>
              </div>
              <span className="font-mono text-base font-bold text-amber-900">{maintenanceUnits} Unit</span>
            </div>
          </div>

          <div className="pt-2">
            <Link
              to="/owner/units"
              className="w-full py-2.5 bg-[#FAF8F5] hover:bg-[#F2ECE1] border border-[#DDD7CC] text-xs font-medium text-neutral-800 rounded-xl transition-colors flex items-center justify-center gap-2"
            >
              <span>Kelola Semua Unit Villa</span>
              <ArrowUpRight className="w-4 h-4 text-[#B8935A]" />
            </Link>
          </div>
        </div>
      </div>

      {/* Recent Bookings Table */}
      <div className="bg-white rounded-3xl border border-[#EAE8E2] shadow-sm overflow-hidden">
        <div className="p-6 border-b border-neutral-100 flex items-center justify-between">
          <div>
            <h3 className="font-serif text-lg font-semibold text-[#19201E]">Pemesanan Terbaru</h3>
            <p className="text-xs text-neutral-400">Daftar transaksi reservasi villa terkini</p>
          </div>
          <Link
            to="/owner/bookings"
            className="text-xs text-[#B8935A] hover:underline font-medium"
          >
            Lihat Semua Pemesanan →
          </Link>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead className="bg-[#FAF9F6] border-b border-neutral-100 text-neutral-400 font-semibold uppercase text-[10px] tracking-wider">
              <tr>
                <th className="py-3.5 px-6">ID & Tamu</th>
                <th className="py-3.5 px-6">Properti & Unit</th>
                <th className="py-3.5 px-6">Jadwal Menginap</th>
                <th className="py-3.5 px-6 text-right">Total (IDR)</th>
                <th className="py-3.5 px-6 text-center">Status</th>
                <th className="py-3.5 px-6 text-right">Aksi</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-neutral-100">
              {bookings.slice(0, 5).map((b) => (
                <tr key={b.id} className="hover:bg-neutral-50 transition-colors">
                  <td className="py-4 px-6">
                    <p className="font-mono font-semibold text-neutral-900">{b.id}</p>
                    <p className="text-neutral-500 text-[11px]">{b.guestName}</p>
                  </td>
                  <td className="py-4 px-6">
                    <p className="font-medium text-neutral-800">{b.propertyName}</p>
                    <p className="text-neutral-400 text-[11px]">{b.unitName}</p>
                  </td>
                  <td className="py-4 px-6 text-neutral-600">
                    {formatDate(b.checkIn)} - {formatDate(b.checkOut)}
                    <span className="block text-[11px] text-neutral-400">({b.totalNights} Malam)</span>
                  </td>
                  <td className="py-4 px-6 text-right font-mono font-semibold text-neutral-900 tabular-nums">
                    {formatIDR(b.totalPrice)}
                  </td>
                  <td className="py-4 px-6 text-center">
                    <span className={`inline-block px-2.5 py-1 rounded-full text-[10px] font-semibold ${
                      b.bookingStatus === 'Confirmed'
                        ? 'bg-emerald-50 text-emerald-700'
                        : b.bookingStatus === 'Pending'
                        ? 'bg-amber-50 text-amber-700'
                        : b.bookingStatus === 'CheckedIn'
                        ? 'bg-blue-50 text-blue-700'
                        : 'bg-neutral-100 text-neutral-600'
                    }`}>
                      {b.bookingStatus}
                    </span>
                  </td>
                  <td className="py-4 px-6 text-right">
                    <Link
                      to="/owner/bookings"
                      className="px-3 py-1 bg-white border border-[#EAE8E2] hover:bg-neutral-50 rounded-lg text-[11px] font-medium text-neutral-700 transition-colors"
                    >
                      Kelola
                    </Link>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
};
