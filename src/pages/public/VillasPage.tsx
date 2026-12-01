import React, { useState, useMemo } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { useVilla } from '../../context/VillaContext';
import { formatIDR } from '../../utils/format';
import { Search, MapPin, Users, SlidersHorizontal, Star, ArrowRight, X } from 'lucide-react';

export const VillasPage: React.FC = () => {
  const [searchParams, setSearchParams] = useSearchParams();
  const { properties, units } = useVilla();

  // Filters state from URL or defaults
  const [searchTerm, setSearchTerm] = useState('');
  const [selectedArea, setSelectedArea] = useState(searchParams.get('area') || '');
  const [minCapacity, setMinCapacity] = useState(searchParams.get('guests') || '');
  const [priceRange, setPriceRange] = useState<'all' | 'under1m' | '1m-2m' | '2m-3m' | 'above3m'>('all');
  const [sortBy, setSortBy] = useState<'recommended' | 'price-asc' | 'price-desc' | 'rating'>('recommended');
  const [currentPage, setCurrentPage] = useState(1);
  const itemsPerPage = 8;

  const areas = [
    'Puncak',
    'Cisarua',
    'Sentul',
    'Megamendung',
    'Ciawi',
    'Babakan Madang',
    'Tamansari',
    'Citeureup',
    'Sukaraja',
    'Ciomas',
    'Dramaga',
  ];

  // Filtered & Sorted Properties
  const filteredProperties = useMemo(() => {
    return properties.filter((prop) => {
      // 1. Search term (name, location, facilities)
      if (searchTerm.trim()) {
        const term = searchTerm.toLowerCase();
        const matchName = prop.name.toLowerCase().includes(term);
        const matchLoc = prop.location.toLowerCase().includes(term);
        const matchDesc = prop.description.toLowerCase().includes(term);
        if (!matchName && !matchLoc && !matchDesc) return false;
      }

      // 2. Area
      if (selectedArea) {
        if (!prop.location.toLowerCase().includes(selectedArea.toLowerCase())) {
          return false;
        }
      }

      // 3. Capacity & Price checks across property units
      const propUnits = units.filter((u) => u.propertyId === prop.id);
      if (propUnits.length === 0) return true;

      // Min capacity
      if (minCapacity) {
        const capacityNum = parseInt(minCapacity, 10);
        const hasUnitCapacity = propUnits.some((u) => u.capacity >= capacityNum);
        if (!hasUnitCapacity) return false;
      }

      // Price filter
      const lowestPrice = Math.min(...propUnits.map((u) => u.price));
      if (priceRange === 'under1m' && lowestPrice > 1000000) return false;
      if (priceRange === '1m-2m' && (lowestPrice < 1000000 || lowestPrice > 2000000)) return false;
      if (priceRange === '2m-3m' && (lowestPrice < 2000000 || lowestPrice > 3000000)) return false;
      if (priceRange === 'above3m' && lowestPrice < 3000000) return false;

      return true;
    }).sort((a, b) => {
      const aUnits = units.filter((u) => u.propertyId === a.id);
      const bUnits = units.filter((u) => u.propertyId === b.id);
      const aLowest = aUnits.length > 0 ? Math.min(...aUnits.map((u) => u.price)) : 0;
      const bLowest = bUnits.length > 0 ? Math.min(...bUnits.map((u) => u.price)) : 0;

      if (sortBy === 'price-asc') return aLowest - bLowest;
      if (sortBy === 'price-desc') return bLowest - aLowest;
      if (sortBy === 'rating') return b.rating - a.rating;
      return 0; // recommended
    });
  }, [properties, units, searchTerm, selectedArea, minCapacity, priceRange, sortBy]);

  // Pagination
  const totalPages = Math.ceil(filteredProperties.length / itemsPerPage);
  const paginatedProperties = filteredProperties.slice(
    (currentPage - 1) * itemsPerPage,
    currentPage * itemsPerPage
  );

  const resetFilters = () => {
    setSearchTerm('');
    setSelectedArea('');
    setMinCapacity('');
    setPriceRange('all');
    setSortBy('recommended');
    setSearchParams({});
    setCurrentPage(1);
  };

  return (
    <div className="min-h-screen bg-[#FBFBFA] pb-24">
      {/* Header Banner */}
      <section className="bg-[#19201E] text-white py-16 px-4 sm:px-6 lg:px-8">
        <div className="max-w-7xl mx-auto">
          <p className="text-xs uppercase tracking-[0.25em] text-[#B8935A] font-semibold mb-2">
            Katalog Properti Villaré
          </p>
          <h1 className="font-serif text-3xl sm:text-5xl font-light tracking-wide mb-3">
            Eksplorasi Villa Mewah di Bogor
          </h1>
          <p className="text-xs sm:text-sm text-neutral-300 max-w-xl leading-relaxed">
            Menampilkan {properties.length} villa terkurasi dengan standar kenyamanan, privasi, dan kebersihan prima di seluruh penjuru dataran tinggi Bogor.
          </p>
        </div>
      </section>

      {/* Filter and Search Bar */}
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 -mt-6">
        <div className="bg-white p-4 sm:p-5 rounded-2xl shadow-lg border border-[#EAE8E2] space-y-4">
          <div className="grid grid-cols-1 md:grid-cols-4 gap-3">
            {/* Search Input */}
            <div className="relative">
              <Search className="absolute left-3.5 top-3 w-4 h-4 text-neutral-400" />
              <input
                type="text"
                value={searchTerm}
                onChange={(e) => {
                  setSearchTerm(e.target.value);
                  setCurrentPage(1);
                }}
                placeholder="Cari nama villa atau fasilitas..."
                className="w-full pl-10 pr-4 py-2.5 bg-[#F8F7F4] border border-[#E5E1D8] rounded-xl text-xs sm:text-sm text-neutral-900 focus:outline-none focus:border-[#B8935A]"
              />
            </div>

            {/* Area Filter */}
            <div className="relative">
              <MapPin className="absolute left-3.5 top-3 w-4 h-4 text-[#B8935A]" />
              <select
                value={selectedArea}
                onChange={(e) => {
                  setSelectedArea(e.target.value);
                  setCurrentPage(1);
                }}
                className="w-full pl-10 pr-4 py-2.5 bg-[#F8F7F4] border border-[#E5E1D8] rounded-xl text-xs sm:text-sm text-neutral-900 focus:outline-none focus:border-[#B8935A] cursor-pointer"
              >
                <option value="">Semua Area Bogor</option>
                {areas.map((a) => (
                  <option key={a} value={a}>
                    {a}
                  </option>
                ))}
              </select>
            </div>

            {/* Capacity Filter */}
            <div className="relative">
              <Users className="absolute left-3.5 top-3 w-4 h-4 text-[#B8935A]" />
              <select
                value={minCapacity}
                onChange={(e) => {
                  setMinCapacity(e.target.value);
                  setCurrentPage(1);
                }}
                className="w-full pl-10 pr-4 py-2.5 bg-[#F8F7F4] border border-[#E5E1D8] rounded-xl text-xs sm:text-sm text-neutral-900 focus:outline-none focus:border-[#B8935A] cursor-pointer"
              >
                <option value="">Semua Kapasitas</option>
                <option value="2">Minimal 2 Tamu</option>
                <option value="4">Minimal 4 Tamu</option>
                <option value="6">Minimal 6 Tamu</option>
                <option value="8">Minimal 8 Tamu</option>
                <option value="10">10+ Tamu (Grup)</option>
              </select>
            </div>

            {/* Sorting */}
            <div className="relative">
              <select
                value={sortBy}
                onChange={(e) => setSortBy(e.target.value as any)}
                className="w-full px-4 py-2.5 bg-[#F8F7F4] border border-[#E5E1D8] rounded-xl text-xs sm:text-sm text-neutral-900 focus:outline-none focus:border-[#B8935A] cursor-pointer"
              >
                <option value="recommended">Urutkan: Rekomendasi</option>
                <option value="price-asc">Harga: Terendah ke Tertinggi</option>
                <option value="price-desc">Harga: Tertinggi ke Terendah</option>
                <option value="rating">Rating Tertinggi</option>
              </select>
            </div>
          </div>

          {/* Secondary Quick Price Tabs */}
          <div className="flex flex-wrap items-center justify-between gap-2 pt-2 border-t border-neutral-100">
            <div className="flex flex-wrap items-center gap-1.5 text-xs text-neutral-600">
              <span className="text-[11px] font-semibold text-neutral-400 uppercase tracking-wider mr-1">Rentang Harga:</span>
              <button
                onClick={() => setPriceRange('all')}
                className={`px-3 py-1 rounded-md text-xs font-medium transition-colors ${
                  priceRange === 'all'
                    ? 'bg-[#19201E] text-white'
                    : 'bg-[#F2EFE9] text-neutral-700 hover:bg-[#EAE5DC]'
                }`}
              >
                Semua
              </button>
              <button
                onClick={() => setPriceRange('under1m')}
                className={`px-3 py-1 rounded-md text-xs font-medium transition-colors ${
                  priceRange === 'under1m'
                    ? 'bg-[#19201E] text-white'
                    : 'bg-[#F2EFE9] text-neutral-700 hover:bg-[#EAE5DC]'
                }`}
              >
                &lt; Rp1.000.000
              </button>
              <button
                onClick={() => setPriceRange('1m-2m')}
                className={`px-3 py-1 rounded-md text-xs font-medium transition-colors ${
                  priceRange === '1m-2m'
                    ? 'bg-[#19201E] text-white'
                    : 'bg-[#F2EFE9] text-neutral-700 hover:bg-[#EAE5DC]'
                }`}
              >
                Rp1.000.000 - Rp2.000.000
              </button>
              <button
                onClick={() => setPriceRange('2m-3m')}
                className={`px-3 py-1 rounded-md text-xs font-medium transition-colors ${
                  priceRange === '2m-3m'
                    ? 'bg-[#19201E] text-white'
                    : 'bg-[#F2EFE9] text-neutral-700 hover:bg-[#EAE5DC]'
                }`}
              >
                Rp2.000.000 - Rp3.000.000
              </button>
              <button
                onClick={() => setPriceRange('above3m')}
                className={`px-3 py-1 rounded-md text-xs font-medium transition-colors ${
                  priceRange === 'above3m'
                    ? 'bg-[#19201E] text-white'
                    : 'bg-[#F2EFE9] text-neutral-700 hover:bg-[#EAE5DC]'
                }`}
              >
                &gt; Rp3.000.000
              </button>
            </div>

            {(searchTerm || selectedArea || minCapacity || priceRange !== 'all') && (
              <button
                onClick={resetFilters}
                className="text-xs text-rose-600 hover:underline flex items-center gap-1 font-medium"
              >
                <X className="w-3.5 h-3.5" /> Reset Filter
              </button>
            )}
          </div>
        </div>
      </div>

      {/* Villa Grid */}
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 mt-12">
        <div className="flex items-center justify-between mb-6">
          <p className="text-xs text-neutral-500">
            Menampilkan <span className="font-semibold text-neutral-800">{filteredProperties.length}</span> villa
            {selectedArea && ` di area ${selectedArea}`}
          </p>
        </div>

        {paginatedProperties.length === 0 ? (
          <div className="text-center py-20 bg-white rounded-3xl border border-[#EAE8E2] p-8">
            <p className="font-serif text-2xl text-neutral-700 mb-2">Tidak ada villa yang cocok</p>
            <p className="text-xs text-neutral-500 max-w-sm mx-auto mb-6">
              Cobalah mereset filter atau memilih area lain di kawasan Bogor.
            </p>
            <button
              onClick={resetFilters}
              className="px-5 py-2 text-xs font-medium bg-[#19201E] text-white rounded-xl hover:bg-[#B8935A] transition-colors"
            >
              Reset Semua Filter
            </button>
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-7">
            {paginatedProperties.map((prop) => {
              const propUnits = units.filter((u) => u.propertyId === prop.id);
              const lowestPrice = propUnits.length > 0 ? Math.min(...propUnits.map((u) => u.price)) : 1200000;
              const maxCap = propUnits.length > 0 ? Math.max(...propUnits.map((u) => u.capacity)) : 6;
              const primaryImage = prop.images[0] || '/src/assets/images/hero_bogor_luxury_villa_1790733690294.jpg';

              return (
                <div
                  key={prop.id}
                  className="group bg-white rounded-2xl overflow-hidden border border-[#EAE8E2] hover:shadow-xl transition-all duration-300 flex flex-col"
                >
                  <div className="relative aspect-[4/3] overflow-hidden bg-neutral-100">
                    <img
                      src={primaryImage}
                      alt={prop.name}
                      referrerPolicy="no-referrer"
                      className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500"
                    />
                    <div className="absolute top-3 left-3 bg-white/90 backdrop-blur-md px-2.5 py-1 rounded-md text-[11px] font-medium text-[#19201E] flex items-center gap-1 shadow-sm">
                      <MapPin className="w-3 h-3 text-[#B8935A]" />
                      <span>{prop.location}</span>
                    </div>
                    <div className="absolute top-3 right-3 bg-white/90 backdrop-blur-md px-2 py-0.5 rounded-md text-[11px] font-medium text-[#19201E] flex items-center gap-1 shadow-sm">
                      <Star className="w-3 h-3 fill-[#B8935A] text-[#B8935A]" />
                      <span>{prop.rating}</span>
                    </div>
                  </div>

                  <div className="p-5 flex-1 flex flex-col justify-between">
                    <div>
                      <h3 className="font-serif text-lg font-medium text-[#19201E] group-hover:text-[#B8935A] transition-colors line-clamp-1 mb-1">
                        {prop.name}
                      </h3>
                      <p className="text-xs text-neutral-500 line-clamp-2 leading-relaxed mb-3">
                        {prop.description}
                      </p>

                      <div className="flex items-center gap-3 text-xs text-neutral-600 mb-4">
                        <span className="flex items-center gap-1">
                          <Users className="w-3.5 h-3.5 text-[#B8935A]" />
                          <span>Hingga {maxCap} Tamu</span>
                        </span>
                        <span className="text-neutral-300">·</span>
                        <span>{propUnits.length} Unit Tersedia</span>
                      </div>
                    </div>

                    <div className="pt-3 border-t border-neutral-100 flex items-center justify-between">
                      <div>
                        <p className="text-[10px] text-neutral-400 uppercase tracking-wider">Mulai Dari</p>
                        <p className="text-sm font-semibold text-[#19201E] font-mono tabular-nums">
                          {formatIDR(lowestPrice)} <span className="text-[11px] font-normal text-neutral-500 font-sans">/ malam</span>
                        </p>
                      </div>

                      <Link
                        to={`/villas/${prop.id}`}
                        className="px-3.5 py-1.5 bg-[#19201E] group-hover:bg-[#B8935A] text-white text-xs font-medium rounded-lg transition-colors flex items-center gap-1"
                      >
                        <span>Lihat</span>
                        <ArrowRight className="w-3 h-3" />
                      </Link>
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        )}

        {/* Pagination Bar */}
        {totalPages > 1 && (
          <div className="mt-14 flex items-center justify-center gap-2">
            {Array.from({ length: totalPages }).map((_, idx) => (
              <button
                key={idx}
                onClick={() => setCurrentPage(idx + 1)}
                className={`w-9 h-9 rounded-lg text-xs font-medium transition-colors ${
                  currentPage === idx + 1
                    ? 'bg-[#19201E] text-white'
                    : 'bg-white border border-[#EAE8E2] text-neutral-700 hover:bg-[#F2EFE9]'
                }`}
              >
                {idx + 1}
              </button>
            ))}
          </div>
        )}
      </div>
    </div>
  );
};
