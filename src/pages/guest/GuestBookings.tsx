import React, { useState } from 'react';
import { Link } from 'react-router-dom';
import { useAuth } from '../../context/AuthContext';
import { useVilla } from '../../context/VillaContext';
import { formatIDR, formatDate } from '../../utils/format';
import { ReviewModal } from '../../components/common/ReviewModal';
import {
  Calendar,
  FileText,
  CreditCard,
  ArrowRight,
  CheckCircle2,
  Clock,
  Star,
  CheckCircle,
  LogOut,
  Sparkles,
} from 'lucide-react';
import { Booking } from '../../types';

export const GuestBookings: React.FC = () => {
  const { user } = useAuth();
  const { properties, units, bookings, cancelBooking, updateBookingStatus } = useVilla();

  const [activeTab, setActiveTab] = useState<'all' | 'upcoming' | 'active' | 'completed' | 'cancelled'>('all');
  const [selectedBookingForReview, setSelectedBookingForReview] = useState<Booking | null>(null);
  const [isReviewModalOpen, setIsReviewModalOpen] = useState(false);

  const handleOpenReviewModal = (booking: Booking) => {
    setSelectedBookingForReview(booking);
    setIsReviewModalOpen(true);
  };

  const handleGuestCheckout = (bookingId: string) => {
    if (window.confirm('Apakah Anda sudah selesai menginap dan ingin menyelesaikan check-out sekarang?')) {
      updateBookingStatus(bookingId, 'CheckedOut', user?.name || 'Tamu');
      const targetBooking = bookings.find((b) => b.id === bookingId);
      if (targetBooking) {
        setTimeout(() => {
          handleOpenReviewModal(targetBooking);
        }, 300);
      }
    }
  };

  const safeBookings = Array.isArray(bookings)
    ? bookings.filter((b) => Boolean(b && typeof b === 'object'))
    : [];
  const safeProperties = Array.isArray(properties)
    ? properties.filter((p) => Boolean(p && typeof p === 'object'))
    : [];
  const safeUnits = Array.isArray(units)
    ? units.filter((u) => Boolean(u && typeof u === 'object'))
    : [];
  const cleanUserEmail = (typeof user?.email === 'string' ? user.email : '').trim().toLowerCase();
  const myBookings = safeBookings.filter(
    (b) =>
      (Boolean(user?.id) && b.guestId === user?.id) ||
      (Boolean(cleanUserEmail) &&
        (typeof b.guestEmail === 'string' ? b.guestEmail : '').trim().toLowerCase() === cleanUserEmail)
  );

  const filtered = myBookings.filter((b) => {
    if (activeTab === 'upcoming') return b.bookingStatus === 'Confirmed' || b.bookingStatus === 'Pending';
    if (activeTab === 'active') return b.bookingStatus === 'CheckedIn';
    if (activeTab === 'completed') return b.bookingStatus === 'CheckedOut';
    if (activeTab === 'cancelled') return b.bookingStatus === 'Cancelled' || b.bookingStatus === 'Rejected';
    return true;
  });

  return (
    <div className="space-y-6">
      <div>
        <h1 className="font-serif text-2xl sm:text-3xl font-semibold text-[#19201E]">
          Riwayat & Pemesanan Saya
        </h1>
        <p className="text-xs text-neutral-500 mt-1">
          Pantau seluruh reservasi villa Anda, status pembayaran, dan akses invoice resmi.
        </p>
      </div>

      {/* Tabs */}
      <div className="flex flex-wrap items-center gap-2 border-b border-neutral-200 pb-2">
        <button
          onClick={() => setActiveTab('all')}
          className={`px-4 py-2 rounded-xl text-xs font-medium transition-colors ${
            activeTab === 'all'
              ? 'bg-[#19201E] text-white'
              : 'text-neutral-600 hover:bg-[#F2EFE9]'
          }`}
        >
          Semua ({myBookings.length})
        </button>
        <button
          onClick={() => setActiveTab('upcoming')}
          className={`px-4 py-2 rounded-xl text-xs font-medium transition-colors ${
            activeTab === 'upcoming'
              ? 'bg-[#19201E] text-white'
              : 'text-neutral-600 hover:bg-[#F2EFE9]'
          }`}
        >
          Mendatang / Pending
        </button>
        <button
          onClick={() => setActiveTab('active')}
          className={`px-4 py-2 rounded-xl text-xs font-medium transition-colors ${
            activeTab === 'active'
              ? 'bg-[#19201E] text-white'
              : 'text-neutral-600 hover:bg-[#F2EFE9]'
          }`}
        >
          Sedang Menginap
        </button>
        <button
          onClick={() => setActiveTab('completed')}
          className={`px-4 py-2 rounded-xl text-xs font-medium transition-colors ${
            activeTab === 'completed'
              ? 'bg-[#19201E] text-white'
              : 'text-neutral-600 hover:bg-[#F2EFE9]'
          }`}
        >
          Selesai
        </button>
        <button
          onClick={() => setActiveTab('cancelled')}
          className={`px-4 py-2 rounded-xl text-xs font-medium transition-colors ${
            activeTab === 'cancelled'
              ? 'bg-[#19201E] text-white'
              : 'text-neutral-600 hover:bg-[#F2EFE9]'
          }`}
        >
          Dibatalkan
        </button>
      </div>

      {/* Booking List */}
      {filtered.length === 0 ? (
        <div className="bg-white p-12 text-center rounded-3xl border border-[#EAE8E2] space-y-3">
          <Calendar className="w-8 h-8 text-neutral-300 mx-auto" />
          <h3 className="font-serif text-lg text-neutral-700">Tidak ada pemesanan dalam kategori ini</h3>
          <p className="text-xs text-neutral-400">
            Jelajahi villa pilihan kami di Bogor untuk merencanakan liburan berikutnya.
          </p>
          <Link
            to="/villas"
            className="inline-block mt-2 px-5 py-2 bg-[#19201E] text-white text-xs font-medium rounded-xl hover:bg-[#B8935A] transition-colors"
          >
            Eksplorasi Katalog
          </Link>
        </div>
      ) : (
        <div className="space-y-4">
          {filtered.map((b) => {
            const prop = safeProperties.find((p) => p.id === b.propertyId);
            const unit = safeUnits.find((u) => u.id === b.unitId || u.name === b.unitName);
            const bookingImage =
              (Array.isArray(unit?.images) && typeof unit.images[0] === 'string' && unit.images[0]) ||
              (Array.isArray(prop?.images) && typeof prop.images[0] === 'string' && prop.images[0]) ||
              '/images/villa_puncak_view_1790904213657.jpg';

            return (
              <div
                key={b.id}
                className="bg-white p-5 sm:p-6 rounded-3xl border border-[#EAE8E2] shadow-sm hover:shadow-md transition-shadow flex flex-col md:flex-row md:items-center justify-between gap-6"
              >
                <div className="flex flex-col sm:flex-row sm:items-center gap-4">
                  <div className="relative w-full sm:w-28 h-24 sm:h-20 rounded-2xl overflow-hidden bg-neutral-100 border border-neutral-200 shrink-0 shadow-2xs">
                    <img
                      src={bookingImage}
                      alt={b.propertyName}
                      onError={(e) => {
                        (e.target as HTMLImageElement).src =
                          '/images/villa_puncak_view_1790904213657.jpg';
                      }}
                      className="w-full h-full object-cover"
                    />
                  </div>

                  <div className="space-y-1.5">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="font-mono text-xs font-bold text-neutral-900">{b.id}</span>
                      <span className="text-[10px] text-neutral-300">·</span>
                      <span className={`text-[10px] font-semibold px-2 py-0.5 rounded ${
                        b.bookingStatus === 'Confirmed'
                          ? 'bg-emerald-100 text-emerald-800'
                          : b.bookingStatus === 'CheckedIn'
                          ? 'bg-blue-100 text-blue-800'
                          : b.bookingStatus === 'CheckedOut'
                          ? 'bg-neutral-100 text-neutral-600'
                          : b.bookingStatus === 'Pending'
                          ? 'bg-amber-100 text-amber-800'
                          : 'bg-rose-100 text-rose-800'
                      }`}>
                        {b.bookingStatus}
                      </span>
                      <span className={`text-[10px] font-semibold px-2 py-0.5 rounded ${
                        b.paymentStatus === 'Paid'
                          ? 'bg-emerald-50 text-emerald-700'
                          : b.paymentStatus === 'Waiting Verification'
                          ? 'bg-purple-100 text-purple-800'
                          : 'bg-amber-50 text-amber-700'
                      }`}>
                        {b.paymentStatus === 'Waiting Verification' ? 'Menunggu ACC Owner' : b.paymentStatus}
                      </span>
                    </div>

                    <h3 className="font-serif text-xl font-medium text-[#19201E]">
                      {b.propertyName}
                    </h3>

                    <p className="text-xs text-neutral-500">
                      Unit: <strong>{b.unitName}</strong> · {b.numberOfGuests} Tamu · {b.totalNights} Malam
                    </p>

                    <div className="flex items-center gap-3 text-xs text-neutral-700">
                      <span>Check-in: <strong>{formatDate(b.checkIn)}</strong></span>
                      <span>·</span>
                      <span>Check-out: <strong>{formatDate(b.checkOut)}</strong></span>
                    </div>
                  </div>
                </div>

              {/* Price & Action */}
              <div className="sm:border-l sm:border-neutral-200 sm:pl-6 text-left sm:text-right flex sm:flex-col items-center sm:items-end justify-between gap-3 shrink-0">
                <div>
                  <p className="text-[10px] uppercase tracking-wider text-neutral-400">Total Biaya (IDR)</p>
                  <p className="font-mono text-lg font-bold text-[#19201E] tabular-nums">
                    {formatIDR(b.totalPrice)}
                  </p>
                </div>

                <div className="flex flex-wrap items-center justify-end gap-2">
                  {/* Review Action for CheckedOut Bookings */}
                  {b.bookingStatus === 'CheckedOut' && (
                    <>
                      {!b.reviewed ? (
                        <button
                          type="button"
                          onClick={() => handleOpenReviewModal(b)}
                          className="px-3.5 py-2 bg-[#B8935A] hover:bg-[#A37E47] text-white rounded-xl text-xs font-semibold transition-all shadow-sm flex items-center gap-1.5 active:scale-95"
                          title="Beri rating dan ulasan untuk pengalaman menginap ini"
                        >
                          <Star className="w-3.5 h-3.5 fill-white text-white" />
                          <span>Beri Rating & Ulasan</span>
                        </button>
                      ) : (
                        <div className="flex items-center gap-1.5">
                          <span className="px-3 py-1.5 bg-emerald-50 text-emerald-800 border border-emerald-200 rounded-xl text-xs font-medium flex items-center gap-1">
                            <CheckCircle className="w-3.5 h-3.5 text-emerald-600" />
                            <span>Sudah Diulas</span>
                          </span>
                          <Link
                            to={`/villas/${b.propertyId}`}
                            className="px-3 py-1.5 bg-[#FAF8F5] hover:bg-[#EAE8E2] text-[#8C734B] border border-[#EBE3D5] rounded-xl text-xs font-medium transition-colors"
                          >
                            Lihat di Villa
                          </Link>
                        </div>
                      )}
                    </>
                  )}

                  {/* Check-out Action for Currently Staying Guests */}
                  {b.bookingStatus === 'CheckedIn' && (
                    <button
                      type="button"
                      onClick={() => handleGuestCheckout(b.id)}
                      className="px-3.5 py-2 bg-[#19201E] hover:bg-[#B8935A] text-white rounded-xl text-xs font-semibold transition-colors flex items-center gap-1.5 shadow-sm"
                      title="Selesaikan menginap dan beri rating villa"
                    >
                      <LogOut className="w-3.5 h-3.5" />
                      <span>Check-out & Ulas</span>
                    </button>
                  )}

                  {b.paymentStatus === 'Paid' ? (
                    <Link
                      to={`/invoices/${b.id}`}
                      className="px-4 py-2 bg-[#19201E] hover:bg-[#B8935A] text-white rounded-xl text-xs font-semibold transition-colors flex items-center gap-1.5 shadow-sm"
                    >
                      <FileText className="w-3.5 h-3.5 text-[#B8935A]" />
                      <span>Tiket & Invoice</span>
                    </Link>
                  ) : b.paymentStatus === 'Waiting Verification' ? (
                    <div className="flex items-center gap-1.5 px-3 py-2 bg-purple-50 text-purple-800 border border-purple-200 rounded-xl text-xs font-semibold" title="Transfer telah dikirim. Menunggu verifikasi & ACC Owner untuk menerbitkan tiket invoice.">
                      <Clock className="w-3.5 h-3.5 text-purple-600 animate-pulse" />
                      <span>Menunggu ACC Owner</span>
                    </div>
                  ) : (
                    <Link
                      to={`/payment/${b.id}`}
                      className="px-4 py-2 bg-amber-600 hover:bg-amber-700 text-white rounded-xl text-xs font-semibold transition-colors flex items-center gap-1.5 shadow-sm"
                    >
                      <CreditCard className="w-3.5 h-3.5" />
                      <span>Bayar Sekarang</span>
                    </Link>
                  )}

                  {b.bookingStatus === 'Pending' && b.paymentStatus !== 'Waiting Verification' && (
                    <button
                      onClick={() => {
                        if (window.confirm('Batalkan pemesanan ini?')) {
                          cancelBooking(b.id, 'Dibatalkan oleh tamu');
                        }
                      }}
                      className="px-3 py-2 border border-neutral-200 text-neutral-500 hover:text-rose-600 rounded-xl text-xs transition-colors"
                    >
                      Batal
                    </button>
                  )}
                </div>
              </div>
            </div>
          );
        })}
        </div>
      )}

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
