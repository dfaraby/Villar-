import React, { useState, useMemo } from 'react';
import { useParams, useNavigate, Link } from 'react-router-dom';
import { useVilla } from '../../context/VillaContext';
import { useAuth } from '../../context/AuthContext';
import { Unit } from '../../types';
import { formatIDR, calculateNights, formatDate } from '../../utils/format';
import { ReviewModal } from '../../components/common/ReviewModal';
import {
  MapPin,
  Star,
  Users,
  Bed,
  Bath,
  CheckCircle,
  ShieldCheck,
  Calendar,
  AlertCircle,
  Share2,
  Heart,
  ArrowLeft,
  Sparkles,
  MessageSquare,
} from 'lucide-react';

export const VillaDetailPage: React.FC = () => {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const { properties, units, bookings, reviews, createBooking, checkAvailability, getUnitBookedDates } = useVilla();
  const { user } = useAuth();

  // Review modal and filter state
  const [isReviewModalOpen, setIsReviewModalOpen] = useState(false);
  const [reviewUnitFilter, setReviewUnitFilter] = useState<string>('ALL');

  // Find property
  const property = properties.find((p) => p.id === id || p.slug === id);
  const propertyUnits = units.filter((u) => u.propertyId === property?.id);

  // Selected Unit state
  const [selectedUnitId, setSelectedUnitId] = useState<string>(
    propertyUnits[0]?.id || ''
  );

  // Booking Form State
  const today = new Date().toISOString().split('T')[0];
  const tomorrow = new Date(Date.now() + 86400000).toISOString().split('T')[0];

  const [checkIn, setCheckIn] = useState<string>(today);
  const [checkOut, setCheckOut] = useState<string>(tomorrow);
  const [guestCount, setGuestCount] = useState<number>(2);
  const [notes, setNotes] = useState<string>('');
  const [bookingError, setBookingError] = useState<string | null>(null);
  const [isSubmitting, setIsSubmitting] = useState<boolean>(false);

  // Active unit
  const activeUnit = useMemo(() => {
    return propertyUnits.find((u) => u.id === selectedUnitId) || propertyUnits[0];
  }, [propertyUnits, selectedUnitId]);

  // Reviews for this property
  const propertyReviews = useMemo(() => {
    if (!property) return [];
    return reviews.filter((r) => r.propertyId === property.id);
  }, [reviews, property]);

  const computedRating = useMemo(() => {
    if (propertyReviews.length === 0) return property?.rating || 4.9;
    const sum = propertyReviews.reduce((acc, r) => acc + r.rating, 0);
    return parseFloat((sum / propertyReviews.length).toFixed(2));
  }, [propertyReviews, property]);

  const filteredReviews = useMemo(() => {
    if (reviewUnitFilter === 'ALL') return propertyReviews;
    const targetUnit = propertyUnits.find((u) => u.id === reviewUnitFilter);
    return propertyReviews.filter(
      (r) => r.unitId === reviewUnitFilter || (targetUnit && r.unitName === targetUnit.name)
    );
  }, [propertyReviews, reviewUnitFilter, propertyUnits]);

  // Check if current user has a checked-out booking for this villa that is not yet reviewed
  const userEligibleBooking = useMemo(() => {
    if (!user || !property) return null;
    return bookings.find(
      (b) =>
        b.guestId === user.id &&
        b.propertyId === property.id &&
        b.bookingStatus === 'CheckedOut' &&
        !b.reviewed
    );
  }, [user, property, bookings]);

  if (!property) {
    return (
      <div className="min-h-screen flex items-center justify-center p-8 bg-[#FBFBFA]">
        <div className="text-center">
          <h2 className="font-serif text-2xl text-neutral-800 mb-2">Properti tidak ditemukan</h2>
          <p className="text-xs text-neutral-500 mb-6">Villa yang Anda cari tidak tersedia dalam katalog kami.</p>
          <Link
            to="/villas"
            className="px-6 py-2.5 bg-[#19201E] text-white text-xs font-medium rounded-xl hover:bg-[#B8935A] transition-colors"
          >
            Kembali ke Katalog
          </Link>
        </div>
      </div>
    );
  }

  // Price calculations
  const nights = calculateNights(checkIn, checkOut);
  const unitPrice = activeUnit ? activeUnit.price : 1500000;
  const subtotal = unitPrice * nights;
  const discount = nights >= 3 ? Math.round(subtotal * 0.05) : 0;
  const cleaningFee = 150000;
  const grandTotal = subtotal - discount + cleaningFee;

  // Booked dates for active unit to inform guest
  const bookedDates = activeUnit ? getUnitBookedDates(activeUnit.id) : [];

  const handleBooking = async (e: React.FormEvent) => {
    e.preventDefault();
    setBookingError(null);

    if (!user) {
      navigate('/login?redirect=' + encodeURIComponent(window.location.pathname));
      return;
    }

    if (!activeUnit) {
      setBookingError('Silakan pilih unit villa.');
      return;
    }

    if (new Date(checkIn) >= new Date(checkOut)) {
      setBookingError('Tanggal Check-out harus setelah Check-in.');
      return;
    }

    setIsSubmitting(true);

    const result = createBooking({
      guestId: user.id,
      guestName: user.name,
      guestEmail: user.email,
      guestPhone: user.phone,
      propertyId: property.id,
      unitId: activeUnit.id,
      checkIn,
      checkOut,
      numberOfGuests: guestCount,
      notes,
    });

    setIsSubmitting(false);

    if (result.success && result.booking) {
      navigate(`/payment/${result.booking.id}`);
    } else {
      setBookingError(result.error || 'Gagal memproses pemesanan. Silakan periksa tanggal.');
    }
  };

  return (
    <div className="min-h-screen bg-[#FBFBFA] pb-24">
      {/* Top Breadcrumb & Actions */}
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-4 flex items-center justify-between text-xs text-neutral-500">
        <Link to="/villas" className="flex items-center gap-1.5 hover:text-[#19201E] transition-colors">
          <ArrowLeft className="w-3.5 h-3.5" />
          <span>Kembali ke Katalog Villa</span>
        </Link>
        <div className="flex items-center gap-3">
          <span className="text-[#B8935A] font-medium">{property.location}</span>
        </div>
      </div>

      {/* Title & Location Header */}
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 mb-6">
        <div className="flex flex-col md:flex-row md:items-end justify-between gap-4">
          <div>
            <div className="flex items-center gap-2 mb-2">
              <span className="text-xs text-[#B8935A] font-semibold uppercase tracking-widest">
                Villaré Signature Stay
              </span>
              <span className="text-neutral-300">·</span>
              <div className="flex items-center gap-1 text-xs font-medium text-neutral-800">
                <Star className="w-3.5 h-3.5 fill-[#B8935A] text-[#B8935A]" />
                <span className="font-semibold">{computedRating.toFixed(2)}</span>
                <span className="text-neutral-400">({propertyReviews.length} ulasan)</span>
              </div>
            </div>
            <h1 className="font-serif text-3xl sm:text-4xl text-[#19201E] font-medium">
              {property.name}
            </h1>
            <p className="text-xs sm:text-sm text-neutral-500 flex items-center gap-1.5 mt-2">
              <MapPin className="w-4 h-4 text-[#B8935A]" />
              <span>{property.address}</span>
            </p>
          </div>
        </div>
      </div>

      {/* Gallery Showcase */}
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 mb-12">
        <div className="grid grid-cols-1 md:grid-cols-3 gap-3 rounded-3xl overflow-hidden shadow-lg border border-[#EAE8E2]">
          <div className="md:col-span-2 aspect-[16/10] overflow-hidden bg-neutral-100">
            <img
              src={
                activeUnit?.images?.[0] ||
                property.images[0] ||
                '/images/villa_puncak_view_1790904213657.jpg'
              }
              alt={activeUnit?.name || property.name}
              referrerPolicy="no-referrer"
              onError={(e) => {
                (e.target as HTMLImageElement).src =
                  '/images/villa_puncak_view_1790904213657.jpg';
              }}
              className="w-full h-full object-cover hover:scale-102 transition-transform duration-500"
            />
          </div>
          <div className="grid grid-cols-2 md:grid-cols-1 gap-3">
            <div className="aspect-[16/10] overflow-hidden bg-neutral-100">
              <img
                src={
                  activeUnit?.images?.[1] ||
                  property.images[1] ||
                  '/images/dest_puncak_tea_1790733733540.jpg'
                }
                alt="Villa View"
                referrerPolicy="no-referrer"
                onError={(e) => {
                  (e.target as HTMLImageElement).src =
                    '/images/dest_puncak_tea_1790733733540.jpg';
                }}
                className="w-full h-full object-cover hover:scale-102 transition-transform duration-500"
              />
            </div>
            <div className="aspect-[16/10] overflow-hidden bg-neutral-100">
              <img
                src={
                  activeUnit?.images?.[2] ||
                  property.images[2] ||
                  property.images[0] ||
                  '/images/villa_cisarua_pool_1790733705663.jpg'
                }
                alt="Villa Surroundings"
                referrerPolicy="no-referrer"
                onError={(e) => {
                  (e.target as HTMLImageElement).src =
                    '/images/villa_cisarua_pool_1790733705663.jpg';
                }}
                className="w-full h-full object-cover hover:scale-102 transition-transform duration-500"
              />
            </div>
          </div>
        </div>
      </div>

      {/* Main Content & Sticky Booking Form */}
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-10">
          {/* Left Details (8 cols) */}
          <div className="lg:col-span-7 xl:col-span-8 space-y-10">
            {/* Description */}
            <div className="bg-white p-6 sm:p-8 rounded-3xl border border-[#EAE8E2] shadow-sm">
              <h2 className="font-serif text-2xl text-[#19201E] mb-4">Tentang Villa</h2>
              <p className="text-sm text-neutral-600 leading-relaxed">
                {property.description}
              </p>
            </div>

            {/* Select Unit Module */}
            <div className="bg-white p-6 sm:p-8 rounded-3xl border border-[#EAE8E2] shadow-sm">
              <div className="flex items-center justify-between mb-4">
                <h2 className="font-serif text-2xl text-[#19201E]">Pilihan Unit Villa ({propertyUnits.length} Unit)</h2>
                <span className="text-xs text-neutral-500">Pilih unit untuk melihat fasilitas & harga</span>
              </div>

              <div className="space-y-4">
                {propertyUnits.map((u) => {
                  const isSelected = u.id === activeUnit?.id;
                  return (
                    <div
                      key={u.id}
                      onClick={() => setSelectedUnitId(u.id)}
                      className={`p-5 rounded-2xl border transition-all cursor-pointer ${
                        isSelected
                          ? 'border-[#B8935A] bg-[#FAF8F5] shadow-md ring-1 ring-[#B8935A]'
                          : 'border-[#EAE8E2] hover:border-neutral-300 bg-white'
                      }`}
                    >
                      <div className="flex flex-col md:flex-row md:items-center gap-4">
                        {/* Unit Photo Thumbnail */}
                        <div className="relative w-full md:w-36 h-28 md:h-24 rounded-xl overflow-hidden bg-neutral-100 border border-neutral-200/80 shrink-0">
                          <img
                            src={
                              u.images?.[0] ||
                              property.images[0] ||
                              '/images/villa_puncak_view_1790904213657.jpg'
                            }
                            alt={u.name}
                            onError={(e) => {
                              (e.target as HTMLImageElement).src =
                                property.images[0] ||
                                '/images/villa_puncak_view_1790904213657.jpg';
                            }}
                            className="w-full h-full object-cover transition-transform duration-300 hover:scale-105"
                          />
                          {u.images && u.images.length > 1 && (
                            <span className="absolute bottom-1.5 right-1.5 bg-black/75 backdrop-blur-xs text-white text-[9px] font-semibold px-1.5 py-0.5 rounded font-mono">
                              {u.images.length} Foto
                            </span>
                          )}
                        </div>

                        <div className="flex-1 min-w-0">
                          <div className="flex items-center gap-2">
                            <span className="text-xs font-semibold px-2 py-0.5 rounded bg-neutral-100 text-neutral-700">
                              Unit {u.unitNumber}
                            </span>
                            <h3 className="font-serif text-lg font-medium text-[#19201E]">
                              {u.name}
                            </h3>
                          </div>
                          <p className="text-xs text-neutral-500 mt-1 line-clamp-1">{u.description}</p>
                          <div className="flex items-center gap-4 text-xs text-neutral-600 mt-2">
                            <span className="flex items-center gap-1"><Users className="w-3.5 h-3.5 text-[#B8935A]" /> {u.capacity} Tamu</span>
                            <span className="flex items-center gap-1"><Bed className="w-3.5 h-3.5 text-[#B8935A]" /> {u.bedrooms} Kamar Tidur</span>
                            <span className="flex items-center gap-1"><Bath className="w-3.5 h-3.5 text-[#B8935A]" /> {u.bathrooms} Kamar Mandi</span>
                          </div>
                        </div>

                        <div className="text-right md:border-l md:border-neutral-200 md:pl-6 shrink-0 flex md:flex-col items-center md:items-end justify-between md:justify-center">
                          <div>
                            <p className="text-base font-semibold text-[#19201E] font-mono tabular-nums">
                              {formatIDR(u.price)}
                            </p>
                            <p className="text-[10px] text-neutral-400">per malam</p>
                          </div>
                          <span className={`inline-block mt-2 text-[10px] font-medium px-3 py-1 rounded-lg ${
                            isSelected ? 'bg-[#B8935A] text-white shadow-xs' : 'bg-neutral-100 text-neutral-600'
                          }`}>
                            {isSelected ? 'Dipilih' : 'Pilih Unit'}
                          </span>
                        </div>
                      </div>

                      {/* Amenities Pills inside Unit */}
                      {isSelected && (
                        <div className="mt-4 pt-3 border-t border-neutral-200/60 flex flex-wrap gap-2">
                          {u.amenities.map((amenity, idx) => (
                            <span key={idx} className="text-[11px] text-neutral-700 bg-white px-2.5 py-1 rounded-md border border-neutral-200">
                              ✓ {amenity}
                            </span>
                          ))}
                        </div>
                      )}
                    </div>
                  );
                })}
              </div>
            </div>

            {/* Facilities & Rules */}
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              {/* Facilities */}
              <div className="bg-white p-6 rounded-3xl border border-[#EAE8E2] shadow-sm">
                <h3 className="font-serif text-xl text-[#19201E] mb-4">Fasilitas Properti</h3>
                <ul className="space-y-2.5">
                  {property.facilities.map((fac, idx) => (
                    <li key={idx} className="flex items-center gap-2 text-xs text-neutral-700">
                      <CheckCircle className="w-4 h-4 text-[#B8935A]" />
                      <span>{fac}</span>
                    </li>
                  ))}
                </ul>
              </div>

              {/* Rules */}
              <div className="bg-white p-6 rounded-3xl border border-[#EAE8E2] shadow-sm">
                <h3 className="font-serif text-xl text-[#19201E] mb-4">Tata Tertib Villa</h3>
                <ul className="space-y-2.5">
                  {property.rules.map((rule, idx) => (
                    <li key={idx} className="flex items-center gap-2 text-xs text-neutral-700">
                      <span className="w-1.5 h-1.5 rounded-full bg-[#B8935A]" />
                      <span>{rule}</span>
                    </li>
                  ))}
                </ul>
              </div>
            </div>

            {/* RATING & ULASAN TAMU SECTION */}
            <div className="bg-white p-6 sm:p-8 rounded-3xl border border-[#EAE8E2] shadow-sm space-y-6">
              {/* Header */}
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-6 border-b border-neutral-100">
                <div>
                  <div className="flex items-center gap-2 mb-1">
                    <span className="text-[11px] font-semibold text-[#B8935A] uppercase tracking-wider">
                      Ulasan Nyata dari Tamu
                    </span>
                  </div>
                  <h2 className="font-serif text-2xl text-[#19201E] flex items-center gap-2">
                    <span>Rating & Ulasan Villa</span>
                    <span className="text-sm font-sans font-normal text-neutral-400">
                      ({propertyReviews.length} ulasan)
                    </span>
                  </h2>
                </div>

                <button
                  type="button"
                  onClick={() => setIsReviewModalOpen(true)}
                  className="px-4 py-2.5 bg-[#19201E] hover:bg-[#B8935A] text-white rounded-xl text-xs font-semibold transition-all shadow-sm flex items-center gap-2 shrink-0 self-start sm:self-auto active:scale-95"
                >
                  <Star className="w-4 h-4 fill-[#B8935A] text-[#B8935A]" />
                  <span>Tulis Ulasan Anda</span>
                </button>
              </div>

              {/* Callout Prompt for Logged-In Guest Who Completed Stay / Checked-out */}
              {userEligibleBooking && (
                <div className="p-4 bg-gradient-to-r from-[#FAF8F5] to-[#F5EEDD] rounded-2xl border border-[#EBE3D5] flex flex-col sm:flex-row sm:items-center justify-between gap-4 animate-in fade-in shadow-sm">
                  <div className="flex items-start gap-3">
                    <div className="w-10 h-10 rounded-2xl bg-[#B8935A] text-white flex items-center justify-center shrink-0 shadow-sm">
                      <Sparkles className="w-5 h-5" />
                    </div>
                    <div>
                      <h4 className="text-xs sm:text-sm font-semibold text-[#19201E]">
                        Hai {user?.name}, Anda telah selesai menginap di {userEligibleBooking.unitName}!
                      </h4>
                      <p className="text-[11px] sm:text-xs text-neutral-600 mt-0.5">
                        Bagikan penilaian dan cerita pengalaman Anda untuk membantu tamu lainnya.
                      </p>
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={() => setIsReviewModalOpen(true)}
                    className="px-4 py-2 bg-[#B8935A] hover:bg-[#A37E47] text-white text-xs font-semibold rounded-xl transition-colors shrink-0 shadow-sm active:scale-95"
                  >
                    Beri Ulasan Sekarang →
                  </button>
                </div>
              )}

              {/* Overall Score & Rating Distribution Grid */}
              <div className="grid grid-cols-1 md:grid-cols-12 gap-6 p-5 bg-[#FAF8F5] rounded-2xl border border-[#EBE3D5]">
                {/* Big Score Card */}
                <div className="md:col-span-4 flex flex-col items-center justify-center text-center p-4 border-b md:border-b-0 md:border-r border-[#EAE8E2]">
                  <span className="font-serif text-5xl font-bold text-[#19201E]">
                    {computedRating.toFixed(2)}
                  </span>
                  <div className="flex items-center gap-1 my-2">
                    {[1, 2, 3, 4, 5].map((star) => (
                      <Star
                        key={star}
                        className={`w-4 h-4 ${
                          star <= Math.round(computedRating)
                            ? 'fill-[#B8935A] text-[#B8935A]'
                            : 'text-neutral-300'
                        }`}
                      />
                    ))}
                  </div>
                  <p className="text-xs font-medium text-neutral-600">
                    Berdasarkan {propertyReviews.length} ulasan tamu
                  </p>
                  <span className="mt-2 text-[10px] font-semibold uppercase tracking-wider text-emerald-800 bg-emerald-100/70 px-2.5 py-0.5 rounded-full border border-emerald-300">
                    ✓ 100% Tamu Terverifikasi
                  </span>
                </div>

                {/* Star Bars Breakdown */}
                <div className="md:col-span-8 space-y-2 flex flex-col justify-center px-2">
                  {[5, 4, 3, 2, 1].map((stars) => {
                    const count = propertyReviews.filter((r) => r.rating === stars).length;
                    const pct =
                      propertyReviews.length > 0
                        ? Math.round((count / propertyReviews.length) * 100)
                        : 0;
                    return (
                      <div key={stars} className="flex items-center gap-3 text-xs">
                        <span className="w-14 text-neutral-600 font-medium flex items-center gap-1">
                          <span>{stars}</span>
                          <Star className="w-3 h-3 fill-[#B8935A] text-[#B8935A]" />
                        </span>
                        <div className="flex-1 h-2.5 bg-neutral-200 rounded-full overflow-hidden">
                          <div
                            className="h-full bg-[#B8935A] rounded-full transition-all duration-500"
                            style={{ width: `${pct}%` }}
                          />
                        </div>
                        <span className="w-10 text-right text-neutral-400 font-mono text-[11px]">
                          {pct}%
                        </span>
                      </div>
                    );
                  })}
                </div>
              </div>

              {/* Filter by Unit */}
              <div className="flex flex-wrap items-center gap-2 pt-1">
                <span className="text-xs font-semibold text-neutral-500 mr-1">Filter Unit:</span>
                <button
                  type="button"
                  onClick={() => setReviewUnitFilter('ALL')}
                  className={`px-3 py-1.5 rounded-xl text-xs font-medium transition-all ${
                    reviewUnitFilter === 'ALL'
                      ? 'bg-[#19201E] text-white shadow-sm'
                      : 'bg-[#F5F4F0] text-neutral-600 hover:bg-neutral-200'
                  }`}
                >
                  Semua Unit ({propertyReviews.length})
                </button>
                {propertyUnits.map((u) => {
                  const uCount = propertyReviews.filter(
                    (r) => r.unitId === u.id || r.unitName === u.name
                  ).length;
                  return (
                    <button
                      type="button"
                      key={u.id}
                      onClick={() => setReviewUnitFilter(u.id)}
                      className={`px-3 py-1.5 rounded-xl text-xs font-medium transition-all ${
                        reviewUnitFilter === u.id
                          ? 'bg-[#19201E] text-white shadow-sm'
                          : 'bg-[#F5F4F0] text-neutral-600 hover:bg-neutral-200'
                      }`}
                    >
                      {u.name} ({uCount})
                    </button>
                  );
                })}
              </div>

              {/* Reviews List */}
              <div className="space-y-4 pt-2">
                {filteredReviews.length === 0 ? (
                  <div className="py-12 text-center text-neutral-500 text-xs bg-[#FAF8F5] rounded-2xl border border-dashed border-[#EBE3D5] space-y-2">
                    <MessageSquare className="w-6 h-6 text-neutral-300 mx-auto" />
                    <p className="font-medium text-neutral-600">Belum ada ulasan khusus untuk unit ini.</p>
                    <p className="text-[11px] text-neutral-400">
                      Jadilah yang pertama membagikan ulasan setelah menginap!
                    </p>
                  </div>
                ) : (
                  filteredReviews.map((rev) => (
                    <div
                      key={rev.id}
                      className="p-5 rounded-2xl border border-[#EAE8E2] bg-white hover:border-[#D5CFC5] transition-all space-y-3 shadow-xs"
                    >
                      {/* Reviewer Header */}
                      <div className="flex items-start justify-between gap-3">
                        <div className="flex items-center gap-3">
                          {rev.guestAvatar ? (
                            <img
                              src={rev.guestAvatar}
                              alt={rev.guestName || 'Tamu'}
                              referrerPolicy="no-referrer"
                              onError={(e) => {
                                (e.currentTarget as HTMLImageElement).style.display = 'none';
                              }}
                              className="w-11 h-11 rounded-full object-cover border border-[#EAE8E2] shrink-0"
                            />
                          ) : (
                            <div className="w-11 h-11 rounded-full bg-[#19201E] text-white flex items-center justify-center font-serif text-sm font-semibold shrink-0">
                              {(rev.guestName || 'T').trim().charAt(0).toUpperCase()}
                            </div>
                          )}
                          <div>
                            <div className="flex flex-wrap items-center gap-2">
                              <h4 className="font-semibold text-sm text-[#19201E]">
                                {rev.guestName}
                              </h4>
                              {rev.verifiedStay && (
                                <span className="inline-flex items-center gap-1 text-[10px] font-semibold text-emerald-800 bg-emerald-50 px-2 py-0.5 rounded-full border border-emerald-200">
                                  <ShieldCheck className="w-3 h-3 text-emerald-600" />
                                  <span>Tamu Terverifikasi</span>
                                </span>
                              )}
                            </div>
                            <div className="flex flex-wrap items-center gap-2 text-[11px] text-neutral-400 mt-0.5">
                              {rev.unitName && (
                                <>
                                  <span className="text-neutral-700 font-medium">
                                    Unit: {rev.unitName}
                                  </span>
                                  <span>·</span>
                                </>
                              )}
                              <span>
                                {formatDate(rev.createdAt || rev.stayDate || new Date().toISOString())}
                              </span>
                            </div>
                          </div>
                        </div>

                        {/* Stars */}
                        <div className="flex items-center gap-1 px-2.5 py-1 bg-[#FAF8F5] rounded-xl border border-[#EBE3D5] shrink-0">
                          <Star className="w-3.5 h-3.5 fill-[#B8935A] text-[#B8935A]" />
                          <span className="text-xs font-bold text-[#19201E] font-mono">
                            {rev.rating}.0
                          </span>
                        </div>
                      </div>

                      {/* Comment */}
                      <p className="text-xs sm:text-sm text-neutral-700 leading-relaxed whitespace-pre-line">
                        {rev.comment}
                      </p>
                    </div>
                  ))
                )}
              </div>
            </div>
          </div>

          {/* Right Sticky Booking Box (4 cols) */}
          <div className="lg:col-span-5 xl:col-span-4">
            <div className="sticky top-28 bg-white p-6 rounded-3xl border border-[#EAE8E2] shadow-xl">
              <div className="flex items-baseline justify-between pb-4 border-b border-neutral-100">
                <div>
                  <span className="font-mono text-2xl font-bold text-[#19201E] tabular-nums">
                    {formatIDR(unitPrice)}
                  </span>
                  <span className="text-xs text-neutral-500 font-normal"> / malam</span>
                </div>
                <span className="text-xs font-medium text-emerald-700 bg-emerald-50 px-2 py-0.5 rounded">
                  Tersedia
                </span>
              </div>

              {/* Booking Form */}
              <form onSubmit={handleBooking} className="mt-6 space-y-4">
                {/* Date Inputs */}
                <div className="grid grid-cols-2 gap-2 p-2 bg-[#F8F7F4] rounded-2xl border border-[#EAE8E2]">
                  <div>
                    <label className="block text-[10px] font-semibold uppercase tracking-wider text-neutral-500 mb-1">
                      Check-in
                    </label>
                    <input
                      type="date"
                      value={checkIn}
                      onChange={(e) => setCheckIn(e.target.value)}
                      min={today}
                      required
                      className="w-full text-xs font-medium text-neutral-900 bg-transparent focus:outline-none cursor-pointer"
                    />
                  </div>
                  <div className="border-l border-neutral-200 pl-2">
                    <label className="block text-[10px] font-semibold uppercase tracking-wider text-neutral-500 mb-1">
                      Check-out
                    </label>
                    <input
                      type="date"
                      value={checkOut}
                      onChange={(e) => setCheckOut(e.target.value)}
                      min={checkIn || today}
                      required
                      className="w-full text-xs font-medium text-neutral-900 bg-transparent focus:outline-none cursor-pointer"
                    />
                  </div>
                </div>

                {/* Guests */}
                <div className="p-3 bg-[#F8F7F4] rounded-2xl border border-[#EAE8E2]">
                  <label className="block text-[10px] font-semibold uppercase tracking-wider text-neutral-500 mb-1">
                    Jumlah Tamu (Maks. {activeUnit?.capacity || 6})
                  </label>
                  <select
                    value={guestCount}
                    onChange={(e) => setGuestCount(Number(e.target.value))}
                    className="w-full text-xs font-medium text-neutral-900 bg-transparent focus:outline-none cursor-pointer"
                  >
                    {Array.from({ length: activeUnit?.capacity || 6 }).map((_, i) => (
                      <option key={i + 1} value={i + 1}>
                        {i + 1} Tamu
                      </option>
                    ))}
                  </select>
                </div>

                {/* Special Request / Notes */}
                <div>
                  <label className="block text-[10px] font-semibold uppercase tracking-wider text-neutral-500 mb-1">
                    Catatan Khusus (Opsional)
                  </label>
                  <input
                    type="text"
                    value={notes}
                    onChange={(e) => setNotes(e.target.value)}
                    placeholder="Contoh: Permintaan extra bed, estimasi waktu tiba..."
                    className="w-full px-3 py-2 text-xs bg-[#F8F7F4] rounded-xl border border-[#EAE8E2] focus:outline-none focus:border-[#B8935A]"
                  />
                </div>

                {/* Error Banner */}
                {bookingError && (
                  <div className="p-3 bg-rose-50 border border-rose-200 rounded-xl flex items-start gap-2 text-xs text-rose-700">
                    <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
                    <span>{bookingError}</span>
                  </div>
                )}

                {/* Price Breakdown */}
                <div className="pt-4 border-t border-neutral-100 space-y-2 text-xs text-neutral-600">
                  <div className="flex justify-between">
                    <span>{formatIDR(unitPrice)} × {nights} Malam</span>
                    <span className="font-mono tabular-nums">{formatIDR(subtotal)}</span>
                  </div>

                  {discount > 0 && (
                    <div className="flex justify-between text-emerald-600">
                      <span>Diskon Menginap Panjang (5%)</span>
                      <span className="font-mono tabular-nums">-{formatIDR(discount)}</span>
                    </div>
                  )}

                  <div className="flex justify-between">
                    <span>Biaya Kebersihan & Layanan</span>
                    <span className="font-mono tabular-nums">{formatIDR(cleaningFee)}</span>
                  </div>

                  <div className="pt-3 border-t border-neutral-200 flex justify-between text-sm font-semibold text-[#19201E]">
                    <span>Total Pembayaran (IDR)</span>
                    <span className="font-mono text-base text-[#19201E] tabular-nums">
                      {formatIDR(grandTotal)}
                    </span>
                  </div>
                </div>

                {/* Guest / Public Notice */}
                {!user && (
                  <div className="p-3 bg-[#FAF8F5] border border-[#EBE3D5] rounded-xl text-neutral-600 text-xs flex items-start gap-2">
                    <AlertCircle className="w-4 h-4 text-[#B8935A] shrink-0 mt-0.5" />
                    <span>Anda sedang menjelajah sebagai pengunjung publik. Masuk atau daftar akun untuk menyelesaikan pemesanan unit ini.</span>
                  </div>
                )}

                {/* Submit CTA */}
                <button
                  type="submit"
                  disabled={isSubmitting}
                  className="w-full py-3.5 bg-[#19201E] hover:bg-[#B8935A] text-white font-medium text-xs uppercase tracking-wider rounded-xl transition-all shadow-md disabled:opacity-50 active:scale-[0.99]"
                >
                  {isSubmitting ? (
                    'Memproses Reservasi...'
                  ) : !user ? (
                    'Masuk untuk Memesan Villa'
                  ) : (
                    'Lanjut ke Pembayaran'
                  )}
                </button>

                <p className="text-[11px] text-center text-neutral-400">
                  Pembayaran aman didukung QRIS, VA, dan Bank Transfer
                </p>
              </form>
            </div>
          </div>
        </div>
      </div>

      {/* Review & Rating Modal */}
      {property && (
        <ReviewModal
          isOpen={isReviewModalOpen}
          onClose={() => setIsReviewModalOpen(false)}
          propertyId={property.id}
          propertyName={property.name}
          unitId={userEligibleBooking?.unitId || activeUnit?.id}
          unitName={userEligibleBooking?.unitName || activeUnit?.name}
          bookingId={userEligibleBooking?.id}
          availableUnits={propertyUnits.map((u) => ({ id: u.id, name: u.name }))}
        />
      )}
    </div>
  );
};
