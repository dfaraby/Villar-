import React, { useState } from 'react';
import { useVilla } from '../../context/VillaContext';
import { formatIDR, formatDate } from '../../utils/format';
import { BookingStatus } from '../../types';
import {
  Search,
  CheckCircle,
  XCircle,
  LogIn,
  LogOut,
  Calendar,
  AlertTriangle,
  User,
  Filter,
} from 'lucide-react';

export const OwnerBookings: React.FC = () => {
  const { bookings, payments, updateBookingStatus, cancelBooking, verifyPayment } = useVilla();

  const [searchTerm, setSearchTerm] = useState('');
  const [statusFilter, setStatusFilter] = useState<string>('all');
  const [paymentFilter, setPaymentFilter] = useState<string>('all');
  const [confirmCancelId, setConfirmCancelId] = useState<string | null>(null);
  const [feedbackMessage, setFeedbackMessage] = useState<string | null>(null);

  const showFeedback = (msg: string) => {
    setFeedbackMessage(msg);
    setTimeout(() => {
      setFeedbackMessage((current) => (current === msg ? null : current));
    }, 4000);
  };

  const handleConfirmBookingAndPayment = (bookingId: string, targetStatus: BookingStatus = 'Confirmed') => {
    const pay = payments.find((p) => p.bookingId === bookingId);
    if (pay && targetStatus === 'Confirmed') {
      verifyPayment(pay.id);
    } else {
      updateBookingStatus(bookingId, targetStatus);
    }
    showFeedback(`Booking #${bookingId} berhasil dikonfirmasi & status pembayaran menjadi Paid.`);
  };

  const filtered = bookings.filter((b) => {
    if (statusFilter !== 'all' && b.bookingStatus !== statusFilter) return false;
    if (paymentFilter !== 'all' && b.paymentStatus !== paymentFilter) return false;
    if (searchTerm) {
      const term = searchTerm.toLowerCase();
      return (
        b.id.toLowerCase().includes(term) ||
        b.guestName.toLowerCase().includes(term) ||
        b.propertyName.toLowerCase().includes(term) ||
        b.unitName.toLowerCase().includes(term)
      );
    }
    return true;
  });

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="font-serif text-2xl font-semibold text-[#19201E]">
            Manajemen Reservasi & Booking
          </h1>
          <p className="text-xs text-neutral-500 mt-1">
            Pantau dan kelola seluruh jadwal tamu, konfirmasi, check-in, dan status pembayaran.
          </p>
        </div>
      </div>

      {feedbackMessage && (
        <div className="p-3.5 bg-emerald-50 border border-emerald-200 text-emerald-800 rounded-2xl text-xs font-medium flex items-center gap-2">
          <CheckCircle className="w-4 h-4 text-emerald-600 shrink-0" />
          <span>{feedbackMessage}</span>
        </div>
      )}

      {/* Filter and Search Bar */}
      <div className="bg-white p-4 rounded-2xl border border-[#EAE8E2] shadow-sm flex flex-col md:flex-row items-center justify-between gap-3">
        <div className="relative flex-1 w-full md:max-w-xs">
          <Search className="absolute left-3 top-2.5 w-4 h-4 text-neutral-400" />
          <input
            type="text"
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            placeholder="Cari ID, nama tamu, properti..."
            className="w-full pl-9 pr-3 py-2 text-xs bg-[#F8F7F4] border border-[#EAE8E2] rounded-xl focus:outline-none focus:border-[#B8935A]"
          />
        </div>

        <div className="flex flex-wrap items-center gap-2 w-full md:w-auto">
          {/* Status Filter */}
          <select
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value)}
            className="px-3 py-2 text-xs bg-[#F8F7F4] border border-[#EAE8E2] rounded-xl focus:outline-none focus:border-[#B8935A] cursor-pointer"
          >
            <option value="all">Semua Status Booking</option>
            <option value="Pending">Pending (Menunggu)</option>
            <option value="Confirmed">Confirmed (Terkonfirmasi)</option>
            <option value="CheckedIn">Checked In (Sedang Menginap)</option>
            <option value="CheckedOut">Checked Out (Selesai)</option>
            <option value="Cancelled">Cancelled (Dibatalkan)</option>
            <option value="Rejected">Rejected (Ditolak)</option>
          </select>

          {/* Payment Filter */}
          <select
            value={paymentFilter}
            onChange={(e) => setPaymentFilter(e.target.value)}
            className="px-3 py-2 text-xs bg-[#F8F7F4] border border-[#EAE8E2] rounded-xl focus:outline-none focus:border-[#B8935A] cursor-pointer"
          >
            <option value="all">Semua Status Bayar</option>
            <option value="Paid">Paid (Lunas)</option>
            <option value="Waiting Payment">Waiting Payment</option>
            <option value="Waiting Verification">Waiting Verification</option>
            <option value="Refunded">Refunded</option>
          </select>
        </div>
      </div>

      {/* Bookings Table */}
      <div className="bg-white rounded-3xl border border-[#EAE8E2] shadow-sm overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead className="bg-[#FAF9F6] border-b border-neutral-100 text-neutral-400 font-semibold uppercase text-[10px] tracking-wider">
              <tr>
                <th className="py-3.5 px-6">Booking ID & Tamu</th>
                <th className="py-3.5 px-6">Villa & Unit</th>
                <th className="py-3.5 px-6">Jadwal Tanggal</th>
                <th className="py-3.5 px-6 text-right">Total Bayar (IDR)</th>
                <th className="py-3.5 px-6 text-center">Status Bayar</th>
                <th className="py-3.5 px-6 text-center">Status Booking</th>
                <th className="py-3.5 px-6 text-right">Aksi Operasional</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-neutral-100">
              {filtered.map((b) => (
                <tr key={b.id} className="hover:bg-neutral-50 transition-colors">
                  <td className="py-4 px-6">
                    <p className="font-mono font-bold text-neutral-900">{b.id}</p>
                    <p className="text-neutral-800 font-medium">{b.guestName}</p>
                    <p className="text-[11px] text-neutral-400">{b.guestPhone}</p>
                  </td>

                  <td className="py-4 px-6">
                    <p className="font-medium text-neutral-900">{b.propertyName}</p>
                    <p className="text-[11px] text-neutral-500">{b.unitName} · {b.numberOfGuests} Tamu</p>
                  </td>

                  <td className="py-4 px-6 text-neutral-700">
                    <p>{formatDate(b.checkIn)} - {formatDate(b.checkOut)}</p>
                    <p className="text-[11px] text-neutral-400 font-mono">{b.totalNights} Malam</p>
                  </td>

                  <td className="py-4 px-6 text-right font-mono font-bold text-neutral-900 tabular-nums">
                    {formatIDR(b.totalPrice)}
                    <span className="block text-[10px] font-sans font-normal text-neutral-400">
                      {b.paymentMethod || 'Metode -'}
                    </span>
                  </td>

                  <td className="py-4 px-6 text-center">
                    <span className={`inline-block px-2.5 py-0.5 rounded-full text-[10px] font-semibold ${
                      b.paymentStatus === 'Paid'
                        ? 'bg-emerald-50 text-emerald-700'
                        : b.paymentStatus === 'Waiting Verification'
                        ? 'bg-purple-50 text-purple-700'
                        : 'bg-amber-50 text-amber-700'
                    }`}>
                      {b.paymentStatus}
                    </span>
                  </td>

                  <td className="py-4 px-6 text-center">
                    <span className={`inline-block px-2.5 py-0.5 rounded-full text-[10px] font-semibold ${
                      b.bookingStatus === 'Confirmed'
                        ? 'bg-emerald-100 text-emerald-800'
                        : b.bookingStatus === 'CheckedIn'
                        ? 'bg-blue-100 text-blue-800'
                        : b.bookingStatus === 'CheckedOut'
                        ? 'bg-neutral-100 text-neutral-700'
                        : b.bookingStatus === 'Pending'
                        ? 'bg-amber-100 text-amber-800'
                        : 'bg-rose-100 text-rose-800'
                    }`}>
                      {b.bookingStatus}
                    </span>
                  </td>

                  <td className="py-4 px-6 text-right">
                    <div className="flex items-center justify-end gap-1">
                      {/* Priority ACC button for pending transfers */}
                      {b.paymentStatus === 'Waiting Verification' && (
                        <button
                          onClick={() => handleConfirmBookingAndPayment(b.id, 'Confirmed')}
                          className="px-2.5 py-1 bg-purple-600 hover:bg-purple-700 text-white rounded-lg text-[11px] font-semibold transition-colors flex items-center gap-1 shadow-sm"
                          title="ACC transfer tamu dan terbitkan tiket invoice"
                        >
                          <CheckCircle className="w-3 h-3" />
                          <span>ACC Bayar</span>
                        </button>
                      )}

                      {/* Action buttons depending on state */}
                      {b.bookingStatus === 'Pending' && b.paymentStatus !== 'Waiting Verification' && (
                        <>
                          <button
                            onClick={() => handleConfirmBookingAndPayment(b.id, 'Confirmed')}
                            className="px-2.5 py-1 bg-emerald-600 hover:bg-emerald-700 text-white rounded-lg text-[11px] font-medium transition-colors"
                            title="Konfirmasi Booking & Pembayaran Lunas (Paid)"
                          >
                            Konfirmasi
                          </button>
                          <button
                            onClick={() => updateBookingStatus(b.id, 'Rejected')}
                            className="px-2 py-1 bg-rose-50 text-rose-600 hover:bg-rose-100 rounded-lg text-[11px] font-medium transition-colors"
                            title="Tolak Booking"
                          >
                            Tolak
                          </button>
                        </>
                      )}

                      {b.bookingStatus !== 'Pending' &&
                        b.bookingStatus !== 'Cancelled' &&
                        b.bookingStatus !== 'Rejected' &&
                        (b.paymentStatus === 'Waiting Payment' || b.paymentStatus === 'Pending') && (
                          <button
                            onClick={() => handleConfirmBookingAndPayment(b.id, b.bookingStatus)}
                            className="px-2.5 py-1 bg-emerald-600 hover:bg-emerald-700 text-white rounded-lg text-[11px] font-semibold transition-colors flex items-center gap-1"
                            title="Tandai pembayaran sebagai Paid"
                          >
                            <CheckCircle className="w-3 h-3" />
                            <span>Konfirmasi Paid</span>
                          </button>
                        )}

                      {b.bookingStatus === 'Confirmed' && (
                        <button
                          onClick={() => updateBookingStatus(b.id, 'CheckedIn')}
                          className="px-2.5 py-1 bg-blue-600 hover:bg-blue-700 text-white rounded-lg text-[11px] font-medium transition-colors flex items-center gap-1"
                        >
                          <LogIn className="w-3 h-3" />
                          <span>Check-in</span>
                        </button>
                      )}

                      {b.bookingStatus === 'CheckedIn' && (
                        <button
                          onClick={() => updateBookingStatus(b.id, 'CheckedOut')}
                          className="px-2.5 py-1 bg-neutral-800 hover:bg-black text-white rounded-lg text-[11px] font-medium transition-colors flex items-center gap-1"
                        >
                          <LogOut className="w-3 h-3" />
                          <span>Check-out</span>
                        </button>
                      )}

                      {(b.bookingStatus === 'Confirmed' || b.bookingStatus === 'Pending') && (
                        confirmCancelId === b.id ? (
                          <div className="flex items-center gap-1 ml-1">
                            <button
                              onClick={() => {
                                cancelBooking(b.id, 'Dibatalkan oleh Owner');
                                setConfirmCancelId(null);
                              }}
                              className="px-2 py-1 bg-rose-600 hover:bg-rose-700 text-white rounded-lg text-[10px] font-semibold"
                            >
                              Ya, Batal
                            </button>
                            <button
                              onClick={() => setConfirmCancelId(null)}
                              className="px-2 py-1 bg-neutral-100 hover:bg-neutral-200 text-neutral-600 rounded-lg text-[10px]"
                            >
                              Tidak
                            </button>
                          </div>
                        ) : (
                          <button
                            onClick={() => setConfirmCancelId(b.id)}
                            className="px-2 py-1 text-neutral-400 hover:text-rose-600 text-[11px]"
                            title="Batalkan Booking"
                          >
                            Batal
                          </button>
                        )
                      )}
                    </div>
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
