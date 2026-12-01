import React, { useState } from 'react';
import { useVilla } from '../../context/VillaContext';
import { formatIDR, formatDate } from '../../utils/format';
import {
  FileSpreadsheet,
  Download,
  Calendar,
  Filter,
  TrendingUp,
  Users,
  Layers,
  CreditCard,
  CheckCircle,
} from 'lucide-react';

export const OwnerReports: React.FC = () => {
  const { properties, units, bookings, exportToExcel } = useVilla();

  const [activeReport, setActiveReport] = useState<'bookings' | 'revenue' | 'occupancy' | 'guests' | 'payments'>('bookings');
  const [selectedProperty, setSelectedProperty] = useState<string>('all');
  const [startDate, setStartDate] = useState('2026-09-01');
  const [endDate, setEndDate] = useState('2026-10-31');

  // Revenue totals
  const totalRevenue = bookings
    .filter((b) => b.paymentStatus === 'Paid')
    .reduce((sum, b) => sum + b.totalPrice, 0);

  const handleExport = (type: 'bookings' | 'revenue' | 'occupancy' | 'guests' | 'payments') => {
    exportToExcel(type, { start: startDate, end: endDate });
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="font-serif text-2xl font-semibold text-[#19201E]">
            Laporan Finansial & Export Excel
          </h1>
          <p className="text-xs text-neutral-500 mt-1">
            Unduh laporan resmi format .xlsx untuk kebutuhan audit akuntansi dan performa properti.
          </p>
        </div>

        <button
          onClick={() => handleExport(activeReport)}
          className="px-5 py-2.5 bg-emerald-700 hover:bg-emerald-800 text-white text-xs font-semibold rounded-xl flex items-center gap-2 transition-colors shadow-sm self-start sm:self-auto"
        >
          <Download className="w-4 h-4" />
          <span>Export Excel ({activeReport.toUpperCase()})</span>
        </button>
      </div>

      {/* Report Selection Tabs */}
      <div className="grid grid-cols-2 sm:grid-cols-5 gap-2.5">
        <button
          onClick={() => setActiveReport('bookings')}
          className={`p-4 rounded-2xl border text-left transition-all ${
            activeReport === 'bookings'
              ? 'bg-[#19201E] text-white border-[#19201E] shadow-md'
              : 'bg-white border-[#EAE8E2] text-neutral-700 hover:bg-neutral-50'
          }`}
        >
          <Calendar className="w-5 h-5 mb-2 text-[#B8935A]" />
          <p className="text-xs font-semibold">Laporan Booking</p>
          <p className={`text-[10px] ${activeReport === 'bookings' ? 'text-neutral-300' : 'text-neutral-400'}`}>
            Detail seluruh reservasi
          </p>
        </button>

        <button
          onClick={() => setActiveReport('revenue')}
          className={`p-4 rounded-2xl border text-left transition-all ${
            activeReport === 'revenue'
              ? 'bg-[#19201E] text-white border-[#19201E] shadow-md'
              : 'bg-white border-[#EAE8E2] text-neutral-700 hover:bg-neutral-50'
          }`}
        >
          <TrendingUp className="w-5 h-5 mb-2 text-[#B8935A]" />
          <p className="text-xs font-semibold">Laporan Revenue</p>
          <p className={`text-[10px] ${activeReport === 'revenue' ? 'text-neutral-300' : 'text-neutral-400'}`}>
            Arus pendapatan bersih IDR
          </p>
        </button>

        <button
          onClick={() => setActiveReport('occupancy')}
          className={`p-4 rounded-2xl border text-left transition-all ${
            activeReport === 'occupancy'
              ? 'bg-[#19201E] text-white border-[#19201E] shadow-md'
              : 'bg-white border-[#EAE8E2] text-neutral-700 hover:bg-neutral-50'
          }`}
        >
          <Layers className="w-5 h-5 mb-2 text-[#B8935A]" />
          <p className="text-xs font-semibold">Laporan Okupansi</p>
          <p className={`text-[10px] ${activeReport === 'occupancy' ? 'text-neutral-300' : 'text-neutral-400'}`}>
            Tingkat utilisasi unit
          </p>
        </button>

        <button
          onClick={() => setActiveReport('guests')}
          className={`p-4 rounded-2xl border text-left transition-all ${
            activeReport === 'guests'
              ? 'bg-[#19201E] text-white border-[#19201E] shadow-md'
              : 'bg-white border-[#EAE8E2] text-neutral-700 hover:bg-neutral-50'
          }`}
        >
          <Users className="w-5 h-5 mb-2 text-[#B8935A]" />
          <p className="text-xs font-semibold">Laporan Tamu</p>
          <p className={`text-[10px] ${activeReport === 'guests' ? 'text-neutral-300' : 'text-neutral-400'}`}>
            Analisis spending & repeat guest
          </p>
        </button>

        <button
          onClick={() => setActiveReport('payments')}
          className={`p-4 rounded-2xl border text-left transition-all ${
            activeReport === 'payments'
              ? 'bg-[#19201E] text-white border-[#19201E] shadow-md'
              : 'bg-white border-[#EAE8E2] text-neutral-700 hover:bg-neutral-50'
          }`}
        >
          <CreditCard className="w-5 h-5 mb-2 text-[#B8935A]" />
          <p className="text-xs font-semibold">Laporan Pembayaran</p>
          <p className={`text-[10px] ${activeReport === 'payments' ? 'text-neutral-300' : 'text-neutral-400'}`}>
            QRIS, VA, dan transfer bank
          </p>
        </button>
      </div>

      {/* Filter Parameters */}
      <div className="bg-white p-5 rounded-3xl border border-[#EAE8E2] shadow-sm flex flex-col sm:flex-row items-center justify-between gap-4">
        <div className="flex flex-wrap items-center gap-3 w-full sm:w-auto text-xs">
          <div>
            <label className="block text-[10px] font-semibold uppercase tracking-wider text-neutral-400 mb-1">
              Filter Properti:
            </label>
            <select
              value={selectedProperty}
              onChange={(e) => setSelectedProperty(e.target.value)}
              className="px-3 py-1.5 bg-[#F8F7F4] border border-[#EAE8E2] rounded-xl focus:outline-none"
            >
              <option value="all">Semua Properti ({properties.length})</option>
              {properties.map((p) => (
                <option key={p.id} value={p.id}>
                  {p.name}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label className="block text-[10px] font-semibold uppercase tracking-wider text-neutral-400 mb-1">
              Mulai Tanggal:
            </label>
            <input
              type="date"
              value={startDate}
              onChange={(e) => setStartDate(e.target.value)}
              className="px-3 py-1.5 bg-[#F8F7F4] border border-[#EAE8E2] rounded-xl focus:outline-none"
            />
          </div>

          <div>
            <label className="block text-[10px] font-semibold uppercase tracking-wider text-neutral-400 mb-1">
              Sampai Tanggal:
            </label>
            <input
              type="date"
              value={endDate}
              onChange={(e) => setEndDate(e.target.value)}
              className="px-3 py-1.5 bg-[#F8F7F4] border border-[#EAE8E2] rounded-xl focus:outline-none"
            />
          </div>
        </div>

        <div className="text-right">
          <p className="text-[10px] uppercase tracking-wider text-neutral-400">Total Akumulasi Revenue Terverifikasi</p>
          <p className="font-mono text-xl font-bold text-[#19201E] tabular-nums">
            {formatIDR(totalRevenue)}
          </p>
        </div>
      </div>

      {/* Report Data Preview Table */}
      <div className="bg-white rounded-3xl border border-[#EAE8E2] shadow-sm overflow-hidden">
        <div className="p-6 border-b border-neutral-100 flex items-center justify-between">
          <div className="flex items-center gap-2">
            <FileSpreadsheet className="w-5 h-5 text-emerald-600" />
            <h3 className="font-serif text-lg font-semibold text-[#19201E]">
              Pratinjau Data Laporan ({activeReport.toUpperCase()})
            </h3>
          </div>
          <span className="text-xs text-neutral-400 font-mono">Format Output: .xlsx</span>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead className="bg-[#FAF9F6] border-b border-neutral-100 text-neutral-400 font-semibold uppercase text-[10px] tracking-wider">
              <tr>
                <th className="py-3 px-6">ID / Entitas</th>
                <th className="py-3 px-6">Nama Tamu / Unit</th>
                <th className="py-3 px-6">Properti & Lokasi</th>
                <th className="py-3 px-6">Periode</th>
                <th className="py-3 px-6 text-right">Nilai Transaksi (IDR)</th>
                <th className="py-3 px-6 text-center">Status</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-neutral-100">
              {bookings.map((b) => (
                <tr key={b.id} className="hover:bg-neutral-50 transition-colors">
                  <td className="py-3.5 px-6 font-mono font-medium text-neutral-900">{b.id}</td>
                  <td className="py-3.5 px-6 font-medium text-neutral-800">{b.guestName}</td>
                  <td className="py-3.5 px-6 text-neutral-600">
                    {b.propertyName}
                    <span className="block text-[11px] text-neutral-400">{b.unitName}</span>
                  </td>
                  <td className="py-3.5 px-6 text-neutral-500 font-mono text-[11px]">
                    {b.checkIn} s/d {b.checkOut}
                  </td>
                  <td className="py-3.5 px-6 text-right font-mono font-bold text-neutral-900 tabular-nums">
                    {formatIDR(b.totalPrice)}
                  </td>
                  <td className="py-3.5 px-6 text-center">
                    <span className="inline-block px-2 py-0.5 rounded text-[10px] font-semibold bg-emerald-50 text-emerald-800">
                      {b.paymentStatus}
                    </span>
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
