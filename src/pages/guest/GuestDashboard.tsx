import React, { useState } from 'react';
import { Link } from 'react-router-dom';
import { useAuth } from '../../context/AuthContext';
import { useVilla } from '../../context/VillaContext';
import { formatIDR, formatDate } from '../../utils/format';
import { ReviewModal } from '../../components/common/ReviewModal';
import { Calendar, MapPin, ArrowRight, CreditCard, Sparkles, CheckCircle2, Clock, Star } from 'lucide-react';
import { Booking } from '../../types';

export const GuestDashboard: React.FC = () => {
  const { user } = useAuth();
  const { bookings } = useVilla();

  const [selectedBookingForReview, setSelectedBookingForReview] = useState<Booking | null>(null);
  const [isReviewModalOpen, setIsReviewModalOpen] = useState(false);

  // Filter only current guest's bookings
  const safeBookings = Array.isArray(bookings)
    ? bookings.filter((b) => Boolean(b && typeof b === 'object'))
    : [];
  const cleanUserEmail = (typeof user?.email === 'string' ? user.email : '').trim().toLowerCase();
  const myBookings = safeBookings.filter(
    (b) =>
      (Boolean(user?.id) && b.guestId === user?.id) ||
      (Boolean(cleanUserEmail) &&
        (typeof b.guestEmail === 'string' ? b.guestEmail : '').trim().toLowerCase() === cleanUserEmail)
  );

  // Active / Upcoming / Unreviewed Completed
  const activeBooking = myBookings.find((b) => b.bookingStatus === 'CheckedIn');
  const upcomingBooking = myBookings.find((b) => b.bookingStatus === 'Confirmed');
  const pendingPaymentBooking = myBookings.find((b) => b.paymentStatus === 'Waiting Payment');
  const unreviewedCompletedBooking = myBookings.find(
    (b) => b.bookingStatus === 'CheckedOut' && !b.reviewed
  );

  return (
    <div className="space-y-8">
      {/* Welcome Banner */}
      <div className="bg-[#19201E] text-white p-6 sm:p-8 rounded-3xl shadow-xl flex flex-col md:flex-row md:items-center justify-between gap-6">
        <div>
          <div className="flex items-center gap-2 mb-2">
            <span className="text-[10px] uppercase tracking-widest text-[#B8935A] font-semibold">
              Member Sanctuary
            </span>
          </div>
          <h1 className="font-serif text-2xl sm:text-3xl font-light">
            Selamat Datang, {user?.name}
          </h1>
          <p className="text-xs text-neutral-300 mt-1 max-w-md">
            Kelola jadwal liburan Anda di Bogor, cek status invoice, dan nikmati ketenangan menginap terbaik.
          </p>
        </div>

        <Link
          to="/villas"
          className="px-5 py-2.5 bg-[#B8935A] hover:bg-[#A37E47] text-white text-xs font-semibold uppercase tracking-wider rounded-xl transition-all shadow-md self-start md:self-auto shrink-0"
        >
          Eksplorasi Villa Baru
        </Link>
      </div>

      {/* Action Notice: Unreviewed Completed Booking (Checkout Completed) */}
      {unreviewedCompletedBooking && (
        <div className="p-4 sm:p-5 bg-gradient-to-r from-[#FAF8F5] to-[#F5EEDD] border border-[#EBE3D5] rounded-2xl flex flex-col sm:flex-row sm:items-center justify-between gap-4 shadow-sm animate-in fade-in">
          <div className="flex items-start gap-3">
            <div className="w-10 h-10 rounded-2xl bg-[#B8935A] text-white flex items-center justify-center shrink-0 shadow-sm">
              <Sparkles className="w-5 h-5" />
            </div>
            <div>
              <p className="text-xs font-bold text-[#19201E]">
                Bagikan Ulasan Menginap Anda di {unreviewedCompletedBooking.propertyName}
              </p>
              <p className="text-xs text-neutral-600 mt-0.5">
                Unit: <strong>{unreviewedCompletedBooking.unitName}</strong> · Anda telah menyelesaikan kunjungan. Bantu calon tamu lain dengan memberikan rating & testimoni Anda.
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={() => {
              setSelectedBookingForReview(unreviewedCompletedBooking);
              setIsReviewModalOpen(true);
            }}
            className="px-4 py-2 bg-[#B8935A] hover:bg-[#A37E47] text-white rounded-xl text-xs font-semibold transition-all shadow-sm flex items-center gap-1.5 self-start sm:self-auto shrink-0 active:scale-95"
          >
            <Star className="w-3.5 h-3.5 fill-white text-white" />
            <span>Beri Rating & Ulasan</span>
          </button>
        </div>
      )}

      {/* Action Notice: Pending Payment */}
      {pendingPaymentBooking && (
        <div className="p-4 sm:p-5 bg-amber-50 border border-amber-200 rounded-2xl flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div className="flex items-start gap-3">
            <Clock className="w-5 h-5 text-amber-600 shrink-0 mt-0.5" />
            <div>
              <p className="text-xs font-bold text-amber-900">
                Pemesanan Menunggu Pembayaran (#{pendingPaymentBooking.id})
              </p>
              <p className="text-xs text-amber-700 mt-0.5">
                {pendingPaymentBooking.propertyName} · Total: <strong>{formatIDR(pendingPaymentBooking.totalPrice)}</strong>
              </p>
            </div>
          </div>

          <Link
            to={`/payment/${pendingPaymentBooking.id}`}
            className="px-4 py-2 bg-amber-600 hover:bg-amber-700 text-white rounded-xl text-xs font-medium transition-colors shadow-sm self-start sm:self-auto"
          >
            Bayar Sekarang via QRIS
          </Link>
        </div>
      )}

      {/* Featured Status: Active / Upcoming */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        {/* Active Booking */}
        <div className="bg-white p-6 rounded-3xl border border-[#EAE8E2] shadow-sm flex flex-col justify-between">
          <div>
            <div className="flex items-center justify-between mb-4">
              <span className="text-[10px] uppercase tracking-wider font-semibold text-neutral-400">
                Menginap Saat Ini
              </span>
              <span className={`px-2 py-0.5 rounded text-[10px] font-semibold ${
                activeBooking ? 'bg-blue-100 text-blue-800' : 'bg-neutral-100 text-neutral-500'
              }`}>
                {activeBooking ? 'Checked-In' : 'Tidak Ada'}
              </span>
            </div>

            {activeBooking ? (
              <div className="space-y-2">
                <h3 className="font-serif text-xl font-medium text-[#19201E]">
                  {activeBooking.propertyName}
                </h3>
                <p className="text-xs text-neutral-500">Unit: {activeBooking.unitName}</p>
                <p className="text-xs text-neutral-700 pt-1">
                  Check-out: <strong>{formatDate(activeBooking.checkOut)}</strong> (Maks. 12:00 WIB)
                </p>
              </div>
            ) : (
              <p className="text-xs text-neutral-400 py-4">
                Anda tidak sedang memiliki jadwal check-in aktif saat ini.
              </p>
            )}
          </div>

          {activeBooking && (
            <div className="pt-4 mt-4 border-t border-neutral-100 flex justify-end">
              <Link
                to={`/invoices/${activeBooking.id}`}
                className="text-xs text-[#B8935A] hover:underline font-medium"
              >
                Lihat Invoice Resmi →
              </Link>
            </div>
          )}
        </div>

        {/* Upcoming Booking */}
        <div className="bg-white p-6 rounded-3xl border border-[#EAE8E2] shadow-sm flex flex-col justify-between">
          <div>
            <div className="flex items-center justify-between mb-4">
              <span className="text-[10px] uppercase tracking-wider font-semibold text-neutral-400">
                Pemesanan Mendatang
              </span>
              <span className={`px-2 py-0.5 rounded text-[10px] font-semibold ${
                upcomingBooking ? 'bg-emerald-100 text-emerald-800' : 'bg-neutral-100 text-neutral-500'
              }`}>
                {upcomingBooking ? 'Confirmed' : 'Kosong'}
              </span>
            </div>

            {upcomingBooking ? (
              <div className="space-y-2">
                <h3 className="font-serif text-xl font-medium text-[#19201E]">
                  {upcomingBooking.propertyName}
                </h3>
                <p className="text-xs text-neutral-500">Unit: {upcomingBooking.unitName}</p>
                <p className="text-xs text-neutral-700 pt-1">
                  Check-in: <strong>{formatDate(upcomingBooking.checkIn)}</strong> (Mulai 14:00 WIB)
                </p>
              </div>
            ) : (
              <p className="text-xs text-neutral-400 py-4">
                Belum ada reservasi mendatang yang terkonfirmasi.
              </p>
            )}
          </div>

          {upcomingBooking ? (
            <div className="pt-4 mt-4 border-t border-neutral-100 flex items-center justify-between">
              <span className="text-xs text-neutral-500">{upcomingBooking.totalNights} Malam</span>
              <Link
                to={`/invoices/${upcomingBooking.id}`}
                className="text-xs text-[#B8935A] hover:underline font-medium"
              >
                Unduh Bukti Reservasi →
              </Link>
            </div>
          ) : (
            <div className="pt-4 mt-4 border-t border-neutral-100 flex justify-end">
              <Link to="/villas" className="text-xs text-[#B8935A] hover:underline font-medium">
                Cari Villa Impian →
              </Link>
            </div>
          )}
        </div>
      </div>

      {/* Recent Bookings List */}
      <div className="bg-white rounded-3xl border border-[#EAE8E2] shadow-sm p-6 sm:p-8 space-y-4">
        <div className="flex items-center justify-between border-b border-neutral-100 pb-4">
          <h2 className="font-serif text-xl text-[#19201E]">Riwayat Reservasi Saya</h2>
          <Link to="/guest/bookings" className="text-xs text-[#B8935A] hover:underline font-medium">
            Lihat Semua →
          </Link>
        </div>

        {myBookings.length === 0 ? (
          <p className="text-xs text-neutral-400 py-6 text-center">
            Belum ada riwayat reservasi. Silakan pilih villa untuk memulai perjalanan Anda.
          </p>
        ) : (
          <div className="divide-y divide-neutral-100">
            {myBookings.slice(0, 3).map((b) => (
              <div key={b.id} className="py-4 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                <div>
                  <div className="flex items-center gap-2 mb-1">
                    <span className="font-mono text-xs font-bold text-neutral-800">{b.id}</span>
                    <span className="text-[10px] text-neutral-400">·</span>
                    <span className="text-xs text-neutral-500">{formatDate(b.createdAt)}</span>
                  </div>
                  <h4 className="font-serif text-base text-[#19201E] font-medium">{b.propertyName}</h4>
                  <p className="text-xs text-neutral-500">
                    {b.unitName} · {formatDate(b.checkIn)} - {formatDate(b.checkOut)} ({b.totalNights} Malam)
                  </p>
                </div>

                <div className="text-left sm:text-right flex sm:flex-col items-center sm:items-end justify-between gap-2">
                  <p className="font-mono text-sm font-bold text-[#19201E] tabular-nums">
                    {formatIDR(b.totalPrice)}
                  </p>

                  <div className="flex items-center gap-2">
                    <span className={`text-[10px] font-semibold px-2 py-0.5 rounded ${
                      b.paymentStatus === 'Paid' ? 'bg-emerald-100 text-emerald-800' : 'bg-amber-100 text-amber-800'
                    }`}>
                      {b.paymentStatus}
                    </span>

                    {b.paymentStatus === 'Paid' ? (
                      <Link
                        to={`/invoices/${b.id}`}
                        className="text-xs text-[#B8935A] hover:underline font-medium"
                      >
                        Invoice
                      </Link>
                    ) : (
                      <Link
                        to={`/payment/${b.id}`}
                        className="text-xs text-amber-700 hover:underline font-medium font-bold"
                      >
                        Bayar
                      </Link>
                    )}
                  </div>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>

      {/* Review Modal */}
      {selectedBookingForReview && (
        <ReviewModal
          isOpen={isReviewModalOpen}
          onClose={() => {
            setIsReviewModalOpen(false);
            setSelectedBookingForReview(null);
          }}
          propertyId={selectedBookingForReview.propertyId}
          propertyName={selectedBookingForReview.propertyName}
          unitId={selectedBookingForReview.unitId}
          unitName={selectedBookingForReview.unitName}
          bookingId={selectedBookingForReview.id}
        />
      )}
    </div>
  );
};
