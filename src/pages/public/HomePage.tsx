import React, { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useVilla } from '../../context/VillaContext';
import { DESTINATIONS } from '../../data/mockData';
import { formatIDR } from '../../utils/format';
import {
  Search,
  Calendar,
  Users,
  MapPin,
  ArrowRight,
  Shield,
  Compass,
  CheckCircle2,
  Star,
} from 'lucide-react';

export const HomePage: React.FC = () => {
  const navigate = useNavigate();
  const { properties, units } = useVilla();

  // Search Bar State
  const [selectedArea, setSelectedArea] = useState('');
  const [guestCount, setGuestCount] = useState('2');

  const handleSearch = (e: React.FormEvent) => {
    e.preventDefault();
    const query = new URLSearchParams();
    if (selectedArea) query.set('area', selectedArea);
    if (guestCount) query.set('guests', guestCount);
    navigate(`/villas?${query.toString()}`);
  };

  // Get 4 featured properties
  const featuredProperties = properties.slice(0, 4);

  return (
    <div className="min-h-screen bg-[#FBFBFA]">
      {/* 1. Hero Section */}
      <section className="relative min-h-[85vh] flex items-center justify-center overflow-hidden">
        {/* Cinematic Backdrop Image with contrast scrim */}
        <div className="absolute inset-0 z-0">
          <img
            src="/src/assets/images/hero_bogor_luxury_villa_1790733690294.jpg"
            alt="Villaré Luxury Villa Bogor"
            referrerPolicy="no-referrer"
            className="w-full h-full object-cover object-center scale-105 transition-transform duration-1000 ease-out"
          />
          <div className="absolute inset-0 bg-gradient-to-t from-[#141A18]/90 via-[#141A18]/50 to-[#141A18]/30" />
        </div>

        {/* Hero Content */}
        <div className="relative z-10 max-w-5xl mx-auto px-4 sm:px-6 lg:px-8 text-center pt-16 pb-24">
          <h1 className="font-serif text-4xl sm:text-6xl lg:text-7xl font-light text-white tracking-wide leading-tight mb-4 text-balance">
            Stay Better, <br className="hidden sm:inline" />
            <span className="font-normal italic">Live Beautifully.</span>
          </h1>

          <p className="max-w-2xl mx-auto text-sm sm:text-base text-neutral-200/90 font-light leading-relaxed mb-10 text-balance">
            Temukan ketenangan paripurna di villa privat pilihan di Puncak, Sentul, Cisarua, dan Megamendung. Ruang istirahat mewah berpadu pesona alam tropis Jawa Barat.
          </p>

          {/* Quick Search Module */}
          <div className="max-w-3xl mx-auto bg-white/95 backdrop-blur-md p-3 sm:p-4 rounded-2xl shadow-2xl border border-white/30 text-left">
            <form onSubmit={handleSearch} className="grid grid-cols-1 sm:grid-cols-3 gap-3">
              {/* Lokasi */}
              <div className="p-2 sm:p-2.5 rounded-xl hover:bg-neutral-50 transition-colors">
                <label className="block text-[11px] font-semibold text-neutral-500 uppercase tracking-wider mb-1 flex items-center gap-1.5">
                  <MapPin className="w-3.5 h-3.5 text-[#B8935A]" /> Lokasi di Bogor
                </label>
                <select
                  value={selectedArea}
                  onChange={(e) => setSelectedArea(e.target.value)}
                  className="w-full text-xs sm:text-sm font-medium text-neutral-800 bg-transparent focus:outline-none cursor-pointer"
                >
                  <option value="">Semua Area Bogor</option>
                  <option value="Puncak">Puncak & Puncak Pass</option>
                  <option value="Cisarua">Cisarua</option>
                  <option value="Sentul">Sentul Highlands</option>
                  <option value="Megamendung">Megamendung</option>
                  <option value="Ciawi">Ciawi</option>
                  <option value="Babakan Madang">Babakan Madang</option>
                </select>
              </div>

              {/* Tamu */}
              <div className="p-2 sm:p-2.5 rounded-xl hover:bg-neutral-50 transition-colors border-t sm:border-t-0 sm:border-l border-neutral-200">
                <label className="block text-[11px] font-semibold text-neutral-500 uppercase tracking-wider mb-1 flex items-center gap-1.5">
                  <Users className="w-3.5 h-3.5 text-[#B8935A]" /> Kapasitas Tamu
                </label>
                <select
                  value={guestCount}
                  onChange={(e) => setGuestCount(e.target.value)}
                  className="w-full text-xs sm:text-sm font-medium text-neutral-800 bg-transparent focus:outline-none cursor-pointer"
                >
                  <option value="2">1 - 2 Tamu</option>
                  <option value="4">3 - 4 Tamu</option>
                  <option value="6">5 - 6 Tamu</option>
                  <option value="8">7 - 8 Tamu</option>
                  <option value="10">9+ Tamu (Rombongan)</option>
                </select>
              </div>

              {/* Submit CTA */}
              <div className="flex items-center sm:pl-2">
                <button
                  type="submit"
                  className="w-full h-full min-h-[46px] bg-[#19201E] hover:bg-[#28322F] text-white text-xs sm:text-sm font-medium rounded-xl flex items-center justify-center gap-2 transition-all shadow-md active:scale-[0.98]"
                >
                  <Search className="w-4 h-4 text-[#B8935A]" />
                  <span>Cari Villa</span>
                </button>
              </div>
            </form>
          </div>

          {/* Quick CTAs */}
          <div className="mt-8 flex flex-wrap items-center justify-center gap-4">
            <Link
              to="/villas"
              className="px-6 py-2.5 text-xs font-medium text-white bg-[#B8935A] hover:bg-[#A37E47] rounded-lg transition-colors shadow-sm"
            >
              Explore Villas
            </Link>
            <Link
              to="/destinations"
              className="px-6 py-2.5 text-xs font-medium text-white/90 hover:text-white bg-white/10 hover:bg-white/20 border border-white/20 rounded-lg transition-colors backdrop-blur-sm"
            >
              Discover Destinations
            </Link>
          </div>
        </div>
      </section>

      {/* 2. Featured Villas Section */}
      <section className="py-20 max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="flex flex-col md:flex-row md:items-end justify-between mb-12">
          <div>
            <p className="text-xs uppercase tracking-widest text-[#B8935A] font-semibold mb-2">
              Koleksi Unggulan
            </p>
            <h2 className="font-serif text-3xl sm:text-4xl text-[#19201E]">
              Villa Pilihan Terbaik di Bogor
            </h2>
          </div>
          <Link
            to="/villas"
            className="mt-4 md:mt-0 text-xs font-medium text-[#19201E] hover:text-[#B8935A] flex items-center gap-1.5 transition-colors group"
          >
            <span>Lihat Semua {properties.length} Villa</span>
            <ArrowRight className="w-4 h-4 group-hover:translate-x-1 transition-transform" />
          </Link>
        </div>

        {/* 3-column / 4-column responsive grid */}
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-7">
          {featuredProperties.map((prop) => {
            // Find lowest price unit in property
            const propUnits = units.filter((u) => u.propertyId === prop.id);
            const lowestPrice = propUnits.length > 0
              ? Math.min(...propUnits.map((u) => u.price))
              : 1500000;
            const primaryImage = prop.images[0] || '/src/assets/images/hero_bogor_luxury_villa_1790733690294.jpg';

            return (
              <div
                key={prop.id}
                className="group bg-white rounded-2xl overflow-hidden border border-[#EAE8E2] hover:shadow-xl transition-all duration-300 flex flex-col"
              >
                {/* Image */}
                <div className="relative aspect-[4/3] overflow-hidden bg-neutral-100">
                  <img
                    src={primaryImage}
                    alt={prop.name}
                    referrerPolicy="no-referrer"
                    className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500"
                  />
                  <div className="absolute top-3 left-3 bg-white/90 backdrop-blur-md px-2.5 py-1 rounded-md text-[11px] font-medium text-[#19201E] flex items-center gap-1">
                    <MapPin className="w-3 h-3 text-[#B8935A]" />
                    <span>{prop.location}</span>
                  </div>
                  <div className="absolute top-3 right-3 bg-white/90 backdrop-blur-md px-2 py-0.5 rounded-md text-[11px] font-medium text-[#19201E] flex items-center gap-1">
                    <Star className="w-3 h-3 fill-[#B8935A] text-[#B8935A]" />
                    <span>{prop.rating}</span>
                  </div>
                </div>

                {/* Body */}
                <div className="p-5 flex-1 flex flex-col justify-between">
                  <div>
                    <h3 className="font-serif text-lg font-medium text-[#19201E] group-hover:text-[#B8935A] transition-colors line-clamp-1 mb-1.5">
                      {prop.name}
                    </h3>
                    <p className="text-xs text-neutral-500 line-clamp-2 leading-relaxed mb-4">
                      {prop.description}
                    </p>
                  </div>

                  <div className="pt-4 border-t border-neutral-100 flex items-center justify-between">
                    <div>
                      <p className="text-[10px] text-neutral-400 uppercase tracking-wider">Mulai Dari</p>
                      <p className="text-sm font-semibold text-[#19201E] font-mono tabular-nums">
                        {formatIDR(lowestPrice)} <span className="text-[11px] font-normal text-neutral-500 font-sans">/ malam</span>
                      </p>
                    </div>

                    <Link
                      to={`/villas/${prop.id}`}
                      className="px-3.5 py-1.5 bg-[#19201E] group-hover:bg-[#B8935A] text-white text-xs font-medium rounded-lg transition-colors"
                    >
                      Detail
                    </Link>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      </section>

      {/* 3. Featured Destinations in Bogor */}
      <section className="py-20 bg-[#F5F4F0] border-y border-[#EAE8E2]">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="text-center max-w-2xl mx-auto mb-14">
            <p className="text-xs uppercase tracking-widest text-[#B8935A] font-semibold mb-2">
              Eksplorasi Wilayah
            </p>
            <h2 className="font-serif text-3xl sm:text-4xl text-[#19201E] mb-3">
              Destinasi Paling Diminati di Bogor
            </h2>
            <p className="text-xs sm:text-sm text-neutral-600 leading-relaxed">
              Setiap sudut Bogor memiliki karakter unik, dari sejuknya perkebunan teh Puncak hingga modernitas bukit Sentul.
            </p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            {DESTINATIONS.slice(0, 3).map((dest) => (
              <Link
                key={dest.slug}
                to={`/destinations/${dest.slug}`}
                className="group relative aspect-[4/3] rounded-2xl overflow-hidden shadow-sm hover:shadow-xl transition-all duration-300"
              >
                <img
                  src={dest.image}
                  alt={dest.name}
                  referrerPolicy="no-referrer"
                  className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-700"
                />
                <div className="absolute inset-0 bg-gradient-to-t from-black/85 via-black/35 to-transparent" />
                <div className="absolute bottom-0 inset-x-0 p-6 text-white">
                  <span className="text-[10px] uppercase tracking-widest text-[#E6C994] font-medium block mb-1">
                    {dest.tagline}
                  </span>
                  <h3 className="font-serif text-2xl font-light tracking-wide mb-1.5 flex items-center justify-between">
                    <span>{dest.name}</span>
                    <ArrowRight className="w-5 h-5 text-white/70 group-hover:translate-x-1 group-hover:text-white transition-all" />
                  </h3>
                  <p className="text-xs text-white/80 line-clamp-2 leading-relaxed">
                    {dest.description}
                  </p>
                </div>
              </Link>
            ))}
          </div>

          <div className="text-center mt-10">
            <Link
              to="/destinations"
              className="inline-flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-[#19201E] hover:text-[#B8935A] transition-colors"
            >
              <span>Jelajahi Semua Destinasi Bogor (Megamendung, Ciawi, Sentul, dll)</span>
              <ArrowRight className="w-4 h-4" />
            </Link>
          </div>
        </div>
      </section>

      {/* 4. Why Villaré — Hospitality Principles */}
      <section className="py-24 max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-12 items-center">
          <div className="space-y-6">
            <div>
              <p className="text-xs uppercase tracking-widest text-[#B8935A] font-semibold mb-2">
                Filosofi Kami
              </p>
              <h2 className="font-serif text-3xl sm:text-4xl text-[#19201E] leading-snug">
                Standar Kenyamanan Tinggi Untuk Pengalaman Tak Terlupakan
              </h2>
            </div>

            <p className="text-sm text-neutral-600 leading-relaxed">
              Villaré lahir dari keinginan untuk menghadirkan ketenangan sejati. Kami tidak sekadar menyewakan properti, melainkan mengkurasi setiap villa agar memiliki standar estetika, privasi, dan kebersihan terbaik.
            </p>

            <div className="space-y-4 pt-2">
              <div className="flex items-start gap-3">
                <CheckCircle2 className="w-5 h-5 text-[#B8935A] shrink-0 mt-0.5" />
                <div>
                  <h4 className="text-sm font-semibold text-[#19201E]">Curated Luxury Villas</h4>
                  <p className="text-xs text-neutral-500">Setiap villa diperiksa secara langsung dari segi kelayakan fasilitas, arsitektur, dan privasi.</p>
                </div>
              </div>

              <div className="flex items-start gap-3">
                <CheckCircle2 className="w-5 h-5 text-[#B8935A] shrink-0 mt-0.5" />
                <div>
                  <h4 className="text-sm font-semibold text-[#19201E]">Easy & Transparent Booking</h4>
                  <p className="text-xs text-neutral-500">Harga final dalam IDR (Rupiah) tanpa biaya tersembunyi. Konfirmasi instan dan jadwal real-time.</p>
                </div>
              </div>

              <div className="flex items-start gap-3">
                <CheckCircle2 className="w-5 h-5 text-[#B8935A] shrink-0 mt-0.5" />
                <div>
                  <h4 className="text-sm font-semibold text-[#19201E]">Metode Pembayaran Lengkap</h4>
                  <p className="text-xs text-neutral-500">Mendukung QRIS langsung scan, Transfer Bank, Virtual Account, dan E-Wallet resmi Indonesia.</p>
                </div>
              </div>

              <div className="flex items-start gap-3">
                <CheckCircle2 className="w-5 h-5 text-[#B8935A] shrink-0 mt-0.5" />
                <div>
                  <h4 className="text-sm font-semibold text-[#19201E]">Hospitality & Concierge Care</h4>
                  <p className="text-xs text-neutral-500">Layanan tim concierge lokal siap membantu kebutuhan check-in hingga rekomendasi kuliner Bogor.</p>
                </div>
              </div>
            </div>
          </div>

          {/* Visual Showcase Box */}
          <div className="relative">
            <div className="aspect-[4/3] rounded-3xl overflow-hidden shadow-2xl border border-[#EAE8E2]">
              <img
                src="/src/assets/images/villa_cisarua_pool_1790733705663.jpg"
                alt="Villaré Hospitality Experience"
                referrerPolicy="no-referrer"
                className="w-full h-full object-cover"
              />
            </div>
            {/* Floating Trust Card */}
            <div className="absolute -bottom-6 -left-6 bg-white p-5 rounded-2xl shadow-xl border border-[#EAE8E2] max-w-xs hidden sm:block">
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 rounded-full bg-[#F5EEDD] text-[#B8935A] flex items-center justify-center">
                  <Shield className="w-5 h-5" />
                </div>
                <div>
                  <p className="text-xs font-semibold text-neutral-900">Garansi Ketersediaan</p>
                  <p className="text-[11px] text-neutral-500">Sistem pencegah double-booking real-time</p>
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* 5. Bottom Call to Action */}
      <section className="bg-[#19201E] text-white py-20">
        <div className="max-w-4xl mx-auto px-4 text-center">
          <p className="text-xs uppercase tracking-widest text-[#B8935A] font-semibold mb-3">
            Rencanakan Liburan Anda
          </p>
          <h2 className="font-serif text-3xl sm:text-5xl font-light mb-6 leading-tight">
            Temukan Ketenangan Villa Terbaik di Bogor
          </h2>
          <p className="text-xs sm:text-sm text-neutral-300 max-w-xl mx-auto leading-relaxed mb-8">
            Waktu istirahat Anda sangat berharga. Pilih villa idaman Anda sekarang dan nikmati pengalaman menginap berkelas bersama orang-orang tercinta.
          </p>
          <div className="flex flex-wrap items-center justify-center gap-4">
            <Link
              to="/villas"
              className="px-8 py-3 bg-[#B8935A] hover:bg-[#A37E47] text-white text-xs font-semibold uppercase tracking-wider rounded-xl transition-all shadow-lg active:scale-95"
            >
              Jelajahi Semua Villa
            </Link>
            <Link
              to="/how-it-works"
              className="px-8 py-3 bg-white/10 hover:bg-white/20 border border-white/20 text-white text-xs font-semibold uppercase tracking-wider rounded-xl transition-all"
            >
              Pelajari Cara Kerja
            </Link>
          </div>
        </div>
      </section>
    </div>
  );
};
